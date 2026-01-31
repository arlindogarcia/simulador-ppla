/**
 * PPLA Label Simulator
 * Emulador de comandos PPLA (Printer Programming Language A)
 * Baseado na documentação Mercury Series
 */

// =====================================
// CONFIGURAÇÃO DE FONTES PPLA
// =====================================
const PPLA_FONTS = {
    '0': { width: 12, height: 20, name: 'Font 0' },
    '1': { width: 8, height: 12, name: 'Font 1' },
    '2': { width: 10, height: 16, name: 'Font 2' },
    '3': { width: 14, height: 22, name: 'Font 3' },
    '4': { width: 18, height: 26, name: 'Font 4' },
    '5': { width: 24, height: 32, name: 'Font 5' },
    '6': { width: 14, height: 19, name: 'Font 6 (OCR-A)' },
    '7': { width: 14, height: 19, name: 'Font 7 (OCR-B)' },
    '8': { width: 50, height: 70, name: 'Font 8' },
    '9': { width: 18, height: 30, name: 'Font 9' },
    'A': { width: 12, height: 20, name: 'Font A' },
    'B': { width: 16, height: 24, name: 'Font B' },
    'C': { width: 20, height: 28, name: 'Font C' },
    'D': { width: 24, height: 32, name: 'Font D' },
    'E': { width: 28, height: 36, name: 'Font E' }
};

// Tipos de código de barras PPLA
const BARCODE_TYPES = {
    'A': { name: 'Code 39', type: 'code39' },
    'a': { name: 'Code 39', type: 'code39' },
    'B': { name: 'Code 39 + Check', type: 'code39_check' },
    'b': { name: 'Code 39 + Check', type: 'code39_check' },
    'C': { name: 'Code 128', type: 'code128' },
    'c': { name: 'Code 128', type: 'code128' },
    'D': { name: 'Interleaved 2 of 5', type: 'i2of5' },
    'd': { name: 'Interleaved 2 of 5', type: 'i2of5' },
    'E': { name: 'EAN-13', type: 'ean13' },
    'e': { name: 'EAN-13', type: 'ean13' },
    'F': { name: 'EAN-8', type: 'ean8' },
    'f': { name: 'EAN-8', type: 'ean8' },
    'G': { name: 'UPC-A', type: 'upca' },
    'g': { name: 'UPC-A', type: 'upca' },
    'H': { name: 'UPC-E', type: 'upce' },
    'h': { name: 'UPC-E', type: 'upce' },
    'I': { name: 'Codabar', type: 'codabar' },
    'i': { name: 'Codabar', type: 'codabar' },
    'J': { name: 'Code 93', type: 'code93' },
    'j': { name: 'Code 93', type: 'code93' },
    'K': { name: 'UCC/EAN-128', type: 'ean128' },
    'k': { name: 'UCC/EAN-128', type: 'ean128' }
};

// =====================================
// CLASSE PRINCIPAL DO SIMULADOR
// =====================================
class PPLASimulator {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.labelWidth = 812;
        this.labelHeight = 406;
        this.dpi = 203;
        this.zoom = 1;
        this.elements = [];
        this.inLabelMode = false;
        this.parsedCommands = [];
        
        this.initCanvas();
        this.setupEventListeners();
    }

    initCanvas() {
        this.canvas.width = this.labelWidth;
        this.canvas.height = this.labelHeight;
        this.clearCanvas();
    }

    setupEventListeners() {
        const input = document.getElementById('ppla-input');
        const widthInput = document.getElementById('label-width');
        const heightInput = document.getElementById('label-height');
        const widthMmInput = document.getElementById('label-width-mm');
        const heightMmInput = document.getElementById('label-height-mm');
        const dpiInput = document.getElementById('label-dpi');

        // Renderização em tempo real
        input.addEventListener('input', () => this.parseAndRender());
        
        // Função de conversão mm -> dots
        const mmToDots = (mm, dpi) => Math.round((mm * dpi) / 25.4);
        const dotsToMm = (dots, dpi) => Math.round((dots * 25.4) / dpi * 10) / 10;
        
        // Atualizar dimensões quando mm mudar
        const updateFromMm = () => {
            const dpi = parseInt(dpiInput.value) || 203;
            const widthMm = parseFloat(widthMmInput.value) || 100;
            const heightMm = parseFloat(heightMmInput.value) || 50;
            
            this.labelWidth = mmToDots(widthMm, dpi);
            this.labelHeight = mmToDots(heightMm, dpi);
            this.dpi = dpi;
            
            widthInput.value = this.labelWidth;
            heightInput.value = this.labelHeight;
            
            this.initCanvas();
            this.parseAndRender();
        };
        
        // Event listeners para campos de mm
        widthMmInput.addEventListener('change', updateFromMm);
        widthMmInput.addEventListener('input', updateFromMm);
        heightMmInput.addEventListener('change', updateFromMm);
        heightMmInput.addEventListener('input', updateFromMm);
        
        // Quando DPI mudar, recalcular dots mantendo mm
        dpiInput.addEventListener('change', updateFromMm);
        
        // Inicializar com valores padrão
        updateFromMm();
    }
    
    // Métodos auxiliares de conversão
    mmToDots(mm) {
        return Math.round((mm * this.dpi) / 25.4);
    }
    
    dotsToMm(dots) {
        return Math.round((dots * 25.4) / this.dpi * 10) / 10;
    }

    clearCanvas() {
        this.ctx.fillStyle = 'white';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.elements = [];
        this.parsedCommands = [];
    }

    setZoom(zoom) {
        this.zoom = Math.max(0.1, Math.min(3, zoom));
        const wrapper = document.getElementById('label-wrapper');
        wrapper.style.transform = `scale(${this.zoom})`;
        document.getElementById('zoom-value').textContent = `${Math.round(this.zoom * 100)}%`;
    }

    // =====================================
    // PARSER DE COMANDOS PPLA
    // =====================================
    parseAndRender() {
        const input = document.getElementById('ppla-input').value;
        this.parse(input);
        this.render();
        this.updateStatus();
    }

    parse(input) {
        this.clearCanvas();
        
        // Converter sequências de escape hexadecimais para caracteres reais
        // Suporta: \x02, \x0D, \x0A, etc.
        let normalized = input
            .replace(/\\x([0-9A-Fa-f]{2})/g, (match, hex) => String.fromCharCode(parseInt(hex, 16)))
            .replace(/<STX>/gi, '\x02')
            .replace(/<CR>/gi, '\r')
            .replace(/<LF>/gi, '\n')
            .replace(/\\r/g, '\r')
            .replace(/\\n/g, '\n');
        
        // Dividir em linhas (considerando \r, \n, \r\n ou STX como separadores)
        const lines = normalized.split(/[\r\n\x02]+/).filter(line => line.trim());
        
        this.inLabelMode = false;
        
        for (const line of lines) {
            this.parseLine(line.trim());
        }
    }

    parseLine(line) {
        if (!line) return;

        // Remover caracteres de controle do início
        line = line.replace(/^[\x00-\x1F]+/, '');
        if (!line) return;

        // Comandos do sistema de 1-2 caracteres
        const upperLine = line.toUpperCase();
        
        if (upperLine === 'L') {
            this.inLabelMode = true;
            this.parsedCommands.push({ type: 'system', command: 'L', desc: 'Início do modo etiqueta' });
            return;
        }

        if (upperLine === 'E') {
            this.inLabelMode = false;
            this.parsedCommands.push({ type: 'system', command: 'E', desc: 'Fim da etiqueta' });
            return;
        }

        // Comandos M (Metric), O (Origin), etc.
        if (/^[MO]\d{4}/.test(upperLine)) {
            const cmd = line[0];
            const value = parseInt(line.substring(1, 5));
            this.parsedCommands.push({ type: 'system', command: cmd, desc: `${cmd}=${value}` });
            return;
        }

        // Comando LD (Label Density) - ex: LD11
        if (/^LD\d+/.test(upperLine)) {
            const density = line.substring(2);
            this.parsedCommands.push({ type: 'system', command: 'LD', desc: `Densidade: ${density}` });
            return;
        }

        // Comando de largura da etiqueta: KWxxxx
        if (upperLine.startsWith('KW')) {
            const width = parseInt(line.substring(2));
            if (!isNaN(width) && width > 0) {
                this.labelWidth = width;
                document.getElementById('label-width').value = width;
                // Atualizar campo mm também
                const widthMm = this.dotsToMm(width);
                document.getElementById('label-width-mm').value = widthMm;
                this.initCanvas();
                this.parsedCommands.push({ type: 'system', command: 'KW', desc: `Largura: ${width} dots (${widthMm}mm)` });
            }
            return;
        }

        // Comando de altura da etiqueta: Qxxxx,yyyy ou Qxxxx+yyyy
        if (upperLine.startsWith('Q') && /^Q\d/.test(upperLine)) {
            const match = line.match(/Q(\d+)[,+]?(\d*)/i);
            if (match) {
                const height = parseInt(match[1]);
                const gap = parseInt(match[2]) || 0;
                if (height > 0) {
                    this.labelHeight = height;
                    document.getElementById('label-height').value = height;
                    // Atualizar campo mm também
                    const heightMm = this.dotsToMm(height);
                    document.getElementById('label-height-mm').value = heightMm;
                    this.initCanvas();
                    this.parsedCommands.push({ type: 'system', command: 'Q', desc: `Altura: ${height} dots (${heightMm}mm), Gap: ${gap}` });
                }
            }
            return;
        }

        // Comando de linha (LO): LOwwwwhhhhyyyyxxxx
        if (upperLine.startsWith('LO')) {
            this.parseLineCommand(line);
            return;
        }

        // Comando de caixa (X): Xswwwwhhhhyyyyxxxx
        if (upperLine.startsWith('X') && /^X\d/.test(upperLine)) {
            this.parseBoxCommand(line);
            return;
        }

        // Tentar parsear como código de barras ou texto
        if (line.length >= 12) {
            const firstChar = line[0];
            const secondChar = line[1];
            
            // Verificar se é código de barras (segundo caractere é letra do tipo)
            if (/[1-4]/.test(firstChar) && /[A-Za-z]/.test(secondChar)) {
                this.parseBarcodeCommand(line);
            }
            // Senão, tentar como texto (primeiro caractere é rotação 1-4, segundo é fonte)
            else if (/[1-4]/.test(firstChar) && /[0-9]/.test(secondChar)) {
                this.parseTextCommand(line);
            }
        }
    }

    // =====================================
    // PARSER DE TEXTO
    // =====================================
    parseTextCommand(line) {
        // Formato PPLA para texto: nfhwSSSyyyyxxxxDATA
        // n = rotação (1 char): 1=0°, 2=90°, 3=180°, 4=270°
        // f = fonte (1 char): 0-9
        // h = multiplicador horizontal (1 char): 1-9
        // w = multiplicador vertical (1 char): 1-9
        // SSS = subtipo de fonte (3 chars): 000, 003, etc.
        // yyyy = coordenada Y em dots (4 chars)
        // xxxx = coordenada X em dots (4 chars)
        // DATA = texto a imprimir
        
        // Formato: nfhw + SSS(3) + yyyy(4) + xxxx(4) + DATA = mínimo 15 chars + 1 data
        if (line.length < 16) return;

        const rotation = parseInt(line[0]);
        const font = line[1];
        const hMult = parseInt(line[2]) || 1;
        const vMult = parseInt(line[3]) || 1;
        const fontSubtype = line.substring(4, 7); // 3 dígitos subtipo
        const yCoord = parseInt(line.substring(7, 11)); // 4 dígitos Y
        const xCoord = parseInt(line.substring(11, 15)); // 4 dígitos X
        const data = line.substring(15); // resto é texto
        
        if (isNaN(rotation) || rotation < 1 || rotation > 4) return;
        if (isNaN(yCoord) || isNaN(xCoord)) return;
        if (!data || data.length === 0) return;

        const fontInfo = PPLA_FONTS[font] || PPLA_FONTS['0'];

        this.elements.push({
            type: 'text',
            rotation,
            font,
            fontInfo,
            hMult: Math.max(1, Math.min(9, hMult)),
            vMult: Math.max(1, Math.min(9, vMult)),
            x: xCoord,
            y: yCoord,
            data
        });

        this.parsedCommands.push({
            type: 'text',
            command: `${line.substring(0, 4)}${yCoord.toString().padStart(4, '0')}${xCoord.toString().padStart(4, '0')}`,
            desc: `"${data}" @ X:${xCoord} Y:${yCoord} Font:${font} H:${hMult} V:${vMult}`
        });
    }

    // =====================================
    // PARSER DE CÓDIGO DE BARRAS
    // =====================================
    parseBarcodeCommand(line) {
        // Formato PPLA para código de barras: ntWNhhhyyyyxxxxDATA
        // n = rotação (1 char): 1=0°, 2=90°, 3=180°, 4=270°
        // t = tipo de código de barras (1 char: A-Z maiúsculo=com texto, minúsculo=sem)
        // W = largura da barra larga (1 char): 2-9
        // N = largura da barra estreita (1 char): 1-9
        // hhh = altura do código em dots (3 chars)
        // yyyy = Y coord (4 chars)
        // xxxx = X coord (4 chars)
        // DATA = dados do código de barras
        
        if (line.length < 15) return;

        const rotation = parseInt(line[0]);
        const barcodeType = line[1]; // Tipo de código (1 char)
        const wideWidth = parseInt(line[2]) || 2;  // Largura barra larga
        const narrowWidth = parseInt(line[3]) || 1; // Largura barra estreita
        const height = parseInt(line.substring(4, 7));
        const yCoord = parseInt(line.substring(7, 11));
        const xCoord = parseInt(line.substring(11, 15));
        const data = line.substring(15);

        if (isNaN(rotation) || rotation < 1 || rotation > 4) return;
        if (isNaN(yCoord) || isNaN(xCoord)) return;
        if (isNaN(height)) return;

        const barcodeInfo = BARCODE_TYPES[barcodeType] || BARCODE_TYPES['A'];

        this.elements.push({
            type: 'barcode',
            rotation,
            barcodeType: barcodeInfo.type,
            barcodeTypeName: barcodeInfo.name,
            height: height || 100,
            narrowWidth: Math.max(1, narrowWidth),
            wideWidth: Math.max(2, wideWidth),
            x: xCoord,
            y: yCoord,
            data: data
        });

        this.parsedCommands.push({
            type: 'barcode',
            command: line.substring(0, 15),
            desc: `${barcodeInfo.name} "${data}" @ (${xCoord}, ${yCoord}) H:${height} W:${wideWidth}/${narrowWidth}`
        });
    }

    // =====================================
    // PARSER DE LINHA
    // =====================================
    parseLineCommand(line) {
        // Formato: LOwwwwhhhhyyyyxxxx
        if (line.length < 18) return;

        const width = parseInt(line.substring(2, 6));
        const height = parseInt(line.substring(6, 10));
        const yCoord = parseInt(line.substring(10, 14));
        const xCoord = parseInt(line.substring(14, 18));

        if (isNaN(width) || isNaN(height) || isNaN(yCoord) || isNaN(xCoord)) return;

        this.elements.push({
            type: 'line',
            width,
            height,
            x: xCoord,
            y: yCoord
        });

        this.parsedCommands.push({
            type: 'line',
            command: line,
            desc: `Linha ${width}x${height} @ (${xCoord}, ${yCoord})`
        });
    }

    // =====================================
    // PARSER DE CAIXA
    // =====================================
    parseBoxCommand(line) {
        // Formato: Xswwwwhhhhyyyyxxxx
        if (line.length < 17) return;

        const stroke = parseInt(line[1]) || 1;
        const width = parseInt(line.substring(2, 6));
        const height = parseInt(line.substring(6, 10));
        const yCoord = parseInt(line.substring(10, 14));
        const xCoord = parseInt(line.substring(14, 18));

        if (isNaN(width) || isNaN(height) || isNaN(yCoord) || isNaN(xCoord)) return;

        this.elements.push({
            type: 'box',
            stroke,
            width,
            height,
            x: xCoord,
            y: yCoord
        });

        this.parsedCommands.push({
            type: 'box',
            command: line,
            desc: `Caixa ${width}x${height} @ (${xCoord}, ${yCoord}) borda:${stroke}`
        });
    }

    // =====================================
    // RENDERIZAÇÃO
    // =====================================
    render() {
        this.ctx.fillStyle = 'white';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        for (const element of this.elements) {
            switch (element.type) {
                case 'text':
                    this.renderText(element);
                    break;
                case 'barcode':
                    this.renderBarcode(element);
                    break;
                case 'line':
                    this.renderLine(element);
                    break;
                case 'box':
                    this.renderBox(element);
                    break;
            }
        }
    }

    renderText(element) {
        const { rotation, font, fontInfo, hMult, vMult, x, y, data } = element;
        
        this.ctx.save();
        
        // Calcular tamanho da fonte baseado nos multiplicadores
        const fontSize = fontInfo.height * vMult;
        const fontFamily = font === '6' || font === '7' ? 'OCR-A, Consolas, monospace' : 'Arial, sans-serif';
        
        // Configurar fonte
        this.ctx.font = `${fontSize}px ${fontFamily}`;
        this.ctx.fillStyle = 'black';
        this.ctx.textBaseline = 'bottom'; // PPLA usa Y da parte inferior

        // PPLA: Y é medido da parte INFERIOR da etiqueta
        // Canvas: Y é medido da parte SUPERIOR
        // Converter: canvasY = labelHeight - y
        const canvasY = this.labelHeight - y;
        
        // Aplicar transformação de rotação
        this.ctx.translate(x, canvasY);
        
        switch (rotation) {
            case 1: // 0° - normal
                break;
            case 2: // 90° clockwise
                this.ctx.rotate(Math.PI / 2);
                break;
            case 3: // 180°
                this.ctx.rotate(Math.PI);
                break;
            case 4: // 270° clockwise
                this.ctx.rotate(-Math.PI / 2);
                break;
        }

        // Aplicar escala horizontal
        this.ctx.scale(hMult, 1);
        
        // Renderizar texto
        this.ctx.fillText(data, 0, 0);
        
        this.ctx.restore();
    }

    renderBarcode(element) {
        const { rotation, barcodeType, height, narrowWidth, wideWidth, x, y, data } = element;
        
        this.ctx.save();
        
        // PPLA: Y é medido da parte INFERIOR da etiqueta
        const canvasY = this.labelHeight - y;
        this.ctx.translate(x, canvasY);
        
        // Aplicar rotação
        switch (rotation) {
            case 2:
                this.ctx.rotate(Math.PI / 2);
                break;
            case 3:
                this.ctx.rotate(Math.PI);
                break;
            case 4:
                this.ctx.rotate(-Math.PI / 2);
                break;
        }

        this.ctx.fillStyle = 'black';

        // Renderizar código de barras baseado no tipo
        switch (barcodeType) {
            case 'code39':
            case 'code39_check':
                this.renderCode39(data, height, narrowWidth, wideWidth);
                break;
            case 'code128':
                this.renderCode128(data, height, narrowWidth);
                break;
            case 'ean13':
                this.renderEAN13(data, height, narrowWidth);
                break;
            case 'ean8':
                this.renderEAN8(data, height, narrowWidth);
                break;
            case 'i2of5':
                this.renderI2of5(data, height, narrowWidth, wideWidth);
                break;
            default:
                this.renderCode39(data, height, narrowWidth, wideWidth);
        }
        
        this.ctx.restore();
    }

    // Code 39 encoding
    renderCode39(data, height, narrowWidth, wideWidth) {
        const patterns = {
            '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn',
            '4': 'nnnwwnnnw', '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw',
            '8': 'wnnwnnwnn', '9': 'nnwwnnwnn', 'A': 'wnnnnwnnw', 'B': 'nnwnnwnnw',
            'C': 'wnwnnwnnn', 'D': 'nnnnwwnnw', 'E': 'wnnnwwnnn', 'F': 'nnwnwwnnn',
            'G': 'nnnnnwwnw', 'H': 'wnnnnwwnn', 'I': 'nnwnnwwnn', 'J': 'nnnnwwwnn',
            'K': 'wnnnnnnww', 'L': 'nnwnnnnww', 'M': 'wnwnnnnwn', 'N': 'nnnnwnnww',
            'O': 'wnnnwnnwn', 'P': 'nnwnwnnwn', 'Q': 'nnnnnnwww', 'R': 'wnnnnnwwn',
            'S': 'nnwnnnwwn', 'T': 'nnnnwnwwn', 'U': 'wwnnnnnnw', 'V': 'nwwnnnnnw',
            'W': 'wwwnnnnnn', 'X': 'nwnnwnnnw', 'Y': 'wwnnwnnnn', 'Z': 'nwwnwnnnn',
            '-': 'nwnnnnwnw', '.': 'wwnnnnwnn', ' ': 'nwwnnnwnn', '*': 'nwnnwnwnn',
            '$': 'nwnwnwnnn', '/': 'nwnwnnnwn', '+': 'nwnnnwnwn', '%': 'nnnwnwnwn'
        };

        // Adicionar caracteres de início/fim
        const fullData = '*' + data.toUpperCase() + '*';
        let xPos = 0;
        const wide = wideWidth;

        for (const char of fullData) {
            const pattern = patterns[char] || patterns['*'];
            for (let i = 0; i < pattern.length; i++) {
                const isWide = pattern[i] === 'w';
                const barWidth = isWide ? wide : narrowWidth;
                
                if (i % 2 === 0) { // Bar (preto)
                    this.ctx.fillRect(xPos, 0, barWidth, height);
                }
                xPos += barWidth;
            }
            xPos += narrowWidth; // Gap entre caracteres
        }

        // Texto abaixo do código de barras
        this.ctx.font = `${Math.min(20, height / 5)}px Arial`;
        this.ctx.textAlign = 'center';
        this.ctx.fillText(data, xPos / 2, height + 5);
    }

    // Code 128 encoding (simplificado)
    renderCode128(data, height, moduleWidth) {
        // Padrões Code 128 (simplificado - Code Set B)
        const startB = [2, 1, 1, 2, 3, 2];
        const stop = [2, 3, 3, 1, 1, 1, 2];
        
        // Tabela de padrões para Code 128B (caracteres ASCII 32-127)
        const patterns = [
            [2,1,2,2,2,2], [2,2,2,1,2,2], [2,2,2,2,2,1], [1,2,1,2,2,3], [1,2,1,3,2,2],
            [1,3,1,2,2,2], [1,2,2,2,1,3], [1,2,2,3,1,2], [1,3,2,2,1,2], [2,2,1,2,1,3],
            [2,2,1,3,1,2], [2,3,1,2,1,2], [1,1,2,2,3,2], [1,2,2,1,3,2], [1,2,2,2,3,1],
            [1,1,3,2,2,2], [1,2,3,1,2,2], [1,2,3,2,2,1], [2,2,3,2,1,1], [2,2,1,1,3,2],
            [2,2,1,2,3,1], [2,1,3,2,1,2], [2,2,3,1,1,2], [3,1,2,1,3,1], [3,1,1,2,2,2],
            [3,2,1,1,2,2], [3,2,1,2,2,1], [3,1,2,2,1,2], [3,2,2,1,1,2], [3,2,2,2,1,1],
            [2,1,2,1,2,3], [2,1,2,3,2,1], [2,3,2,1,2,1], [1,1,1,3,2,3], [1,3,1,1,2,3],
            [1,3,1,3,2,1], [1,1,2,3,1,3], [1,3,2,1,1,3], [1,3,2,3,1,1], [2,1,1,3,1,3],
            [2,3,1,1,1,3], [2,3,1,3,1,1], [1,1,2,1,3,3], [1,1,2,3,3,1], [1,3,2,1,3,1],
            [1,1,3,1,2,3], [1,1,3,3,2,1], [1,3,3,1,2,1], [3,1,3,1,2,1], [2,1,1,3,3,1],
            [2,3,1,1,3,1], [2,1,3,1,1,3], [2,1,3,3,1,1], [2,1,3,1,3,1], [3,1,1,1,2,3],
            [3,1,1,3,2,1], [3,3,1,1,2,1], [3,1,2,1,1,3], [3,1,2,3,1,1], [3,3,2,1,1,1],
            [3,1,4,1,1,1], [2,2,1,4,1,1], [4,3,1,1,1,1], [1,1,1,2,2,4], [1,1,1,4,2,2],
            [1,2,1,1,2,4], [1,2,1,4,2,1], [1,4,1,1,2,2], [1,4,1,2,2,1], [1,1,2,2,1,4],
            [1,1,2,4,1,2], [1,2,2,1,1,4], [1,2,2,4,1,1], [1,4,2,1,1,2], [1,4,2,2,1,1],
            [2,4,1,2,1,1], [2,2,1,1,1,4], [4,1,3,1,1,1], [2,4,1,1,1,2], [1,3,4,1,1,1],
            [1,1,1,2,4,2], [1,2,1,1,4,2], [1,2,1,2,4,1], [1,1,4,2,1,2], [1,2,4,1,1,2],
            [1,2,4,2,1,1], [4,1,1,2,1,2], [4,2,1,1,1,2], [4,2,1,2,1,1], [2,1,2,1,4,1],
            [2,1,4,1,2,1], [4,1,2,1,2,1], [1,1,1,1,4,3], [1,1,1,3,4,1], [1,3,1,1,4,1],
            [1,1,4,1,1,3], [1,1,4,3,1,1], [4,1,1,1,1,3], [4,1,1,3,1,1], [1,1,3,1,4,1],
            [1,1,4,1,3,1], [3,1,1,1,4,1], [4,1,1,1,3,1], [2,1,1,4,1,2], [2,1,1,2,1,4],
            [2,1,1,2,3,2], [2,3,3,1,1,1,2]
        ];

        let xPos = 0;
        
        // Start Code B
        this.drawBarcodePattern(startB, xPos, height, moduleWidth);
        xPos += startB.reduce((a, b) => a + b, 0) * moduleWidth;

        // Data
        let checksum = 104; // Start B value
        for (let i = 0; i < data.length; i++) {
            const charCode = data.charCodeAt(i);
            const value = charCode - 32;
            if (value >= 0 && value < patterns.length) {
                this.drawBarcodePattern(patterns[value], xPos, height, moduleWidth);
                xPos += patterns[value].reduce((a, b) => a + b, 0) * moduleWidth;
                checksum += value * (i + 1);
            }
        }

        // Checksum
        const checksumValue = checksum % 103;
        if (checksumValue < patterns.length) {
            this.drawBarcodePattern(patterns[checksumValue], xPos, height, moduleWidth);
            xPos += patterns[checksumValue].reduce((a, b) => a + b, 0) * moduleWidth;
        }

        // Stop
        this.drawBarcodePattern(stop, xPos, height, moduleWidth);
        xPos += stop.reduce((a, b) => a + b, 0) * moduleWidth;

        // Texto
        this.ctx.font = `${Math.min(18, height / 5)}px Arial`;
        this.ctx.textAlign = 'center';
        this.ctx.fillText(data, xPos / 2, height + 5);
    }

    drawBarcodePattern(pattern, startX, height, moduleWidth) {
        let x = startX;
        for (let i = 0; i < pattern.length; i++) {
            const width = pattern[i] * moduleWidth;
            if (i % 2 === 0) {
                this.ctx.fillRect(x, 0, width, height);
            }
            x += width;
        }
    }

    // EAN-13 encoding
    renderEAN13(data, height, moduleWidth) {
        // Padrões EAN
        const lPatterns = [
            '0001101', '0011001', '0010011', '0111101', '0100011',
            '0110001', '0101111', '0111011', '0110111', '0001011'
        ];
        const gPatterns = [
            '0100111', '0110011', '0011011', '0100001', '0011101',
            '0111001', '0000101', '0010001', '0001001', '0010111'
        ];
        const rPatterns = [
            '1110010', '1100110', '1101100', '1000010', '1011100',
            '1001110', '1010000', '1000100', '1001000', '1110100'
        ];
        const firstDigitPattern = [
            'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG',
            'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'
        ];

        // Pad data to 12 digits (13th is check digit)
        let paddedData = data.replace(/\D/g, '').padStart(12, '0').substring(0, 12);
        
        // Calculate check digit
        let sum = 0;
        for (let i = 0; i < 12; i++) {
            sum += parseInt(paddedData[i]) * (i % 2 === 0 ? 1 : 3);
        }
        const checkDigit = (10 - (sum % 10)) % 10;
        paddedData += checkDigit;

        let xPos = 0;
        moduleWidth = moduleWidth || 2;

        // Start guard (101)
        this.drawEANBars('101', xPos, height, moduleWidth);
        xPos += 3 * moduleWidth;

        // First 6 digits (using L/G patterns based on first digit)
        const firstDigit = parseInt(paddedData[0]);
        const pattern = firstDigitPattern[firstDigit];
        
        for (let i = 1; i <= 6; i++) {
            const digit = parseInt(paddedData[i]);
            const bars = pattern[i - 1] === 'L' ? lPatterns[digit] : gPatterns[digit];
            this.drawEANBars(bars, xPos, height, moduleWidth);
            xPos += 7 * moduleWidth;
        }

        // Center guard (01010)
        this.drawEANBars('01010', xPos, height, moduleWidth);
        xPos += 5 * moduleWidth;

        // Last 6 digits (using R patterns)
        for (let i = 7; i <= 12; i++) {
            const digit = parseInt(paddedData[i]);
            this.drawEANBars(rPatterns[digit], xPos, height, moduleWidth);
            xPos += 7 * moduleWidth;
        }

        // End guard (101)
        this.drawEANBars('101', xPos, height, moduleWidth);
        xPos += 3 * moduleWidth;

        // Text
        this.ctx.font = `${Math.min(16, height / 6)}px Arial`;
        this.ctx.textAlign = 'center';
        this.ctx.fillText(paddedData, xPos / 2, height + 5);
    }

    drawEANBars(pattern, startX, height, moduleWidth) {
        for (let i = 0; i < pattern.length; i++) {
            if (pattern[i] === '1') {
                this.ctx.fillRect(startX + i * moduleWidth, 0, moduleWidth, height);
            }
        }
    }

    // EAN-8 encoding
    renderEAN8(data, height, moduleWidth) {
        const lPatterns = [
            '0001101', '0011001', '0010011', '0111101', '0100011',
            '0110001', '0101111', '0111011', '0110111', '0001011'
        ];
        const rPatterns = [
            '1110010', '1100110', '1101100', '1000010', '1011100',
            '1001110', '1010000', '1000100', '1001000', '1110100'
        ];

        let paddedData = data.replace(/\D/g, '').padStart(7, '0').substring(0, 7);
        
        // Calculate check digit
        let sum = 0;
        for (let i = 0; i < 7; i++) {
            sum += parseInt(paddedData[i]) * (i % 2 === 0 ? 3 : 1);
        }
        const checkDigit = (10 - (sum % 10)) % 10;
        paddedData += checkDigit;

        let xPos = 0;
        moduleWidth = moduleWidth || 2;

        // Start guard
        this.drawEANBars('101', xPos, height, moduleWidth);
        xPos += 3 * moduleWidth;

        // First 4 digits
        for (let i = 0; i < 4; i++) {
            const digit = parseInt(paddedData[i]);
            this.drawEANBars(lPatterns[digit], xPos, height, moduleWidth);
            xPos += 7 * moduleWidth;
        }

        // Center guard
        this.drawEANBars('01010', xPos, height, moduleWidth);
        xPos += 5 * moduleWidth;

        // Last 4 digits
        for (let i = 4; i < 8; i++) {
            const digit = parseInt(paddedData[i]);
            this.drawEANBars(rPatterns[digit], xPos, height, moduleWidth);
            xPos += 7 * moduleWidth;
        }

        // End guard
        this.drawEANBars('101', xPos, height, moduleWidth);
        xPos += 3 * moduleWidth;

        // Text
        this.ctx.font = `${Math.min(14, height / 6)}px Arial`;
        this.ctx.textAlign = 'center';
        this.ctx.fillText(paddedData, xPos / 2, height + 5);
    }

    // Interleaved 2 of 5
    renderI2of5(data, height, narrowWidth, wideWidth) {
        const patterns = {
            '0': 'nnwwn', '1': 'wnnnw', '2': 'nwnnw', '3': 'wwnnn',
            '4': 'nnwnw', '5': 'wnwnn', '6': 'nwwnn', '7': 'nnnww',
            '8': 'wnnwn', '9': 'nwnwn'
        };

        // Pad to even length
        let paddedData = data.replace(/\D/g, '');
        if (paddedData.length % 2 !== 0) {
            paddedData = '0' + paddedData;
        }

        let xPos = 0;
        const wide = wideWidth;

        // Start pattern (nnnn)
        for (let i = 0; i < 4; i++) {
            if (i % 2 === 0) {
                this.ctx.fillRect(xPos, 0, narrowWidth, height);
            }
            xPos += narrowWidth;
        }

        // Encode pairs
        for (let i = 0; i < paddedData.length; i += 2) {
            const barPattern = patterns[paddedData[i]] || 'nnnnn';
            const spacePattern = patterns[paddedData[i + 1]] || 'nnnnn';
            
            for (let j = 0; j < 5; j++) {
                const barWidth = barPattern[j] === 'w' ? wide : narrowWidth;
                const spaceWidth = spacePattern[j] === 'w' ? wide : narrowWidth;
                
                this.ctx.fillRect(xPos, 0, barWidth, height);
                xPos += barWidth + spaceWidth;
            }
        }

        // End pattern (wnn)
        this.ctx.fillRect(xPos, 0, wide, height);
        xPos += wide + narrowWidth;
        this.ctx.fillRect(xPos, 0, narrowWidth, height);
        xPos += narrowWidth;

        // Text
        this.ctx.font = `${Math.min(16, height / 5)}px Arial`;
        this.ctx.textAlign = 'center';
        this.ctx.fillText(paddedData, xPos / 2, height + 5);
    }

    renderLine(element) {
        const { width, height, x, y } = element;
        // PPLA: Y é medido da parte INFERIOR
        const canvasY = this.labelHeight - y - height;
        this.ctx.fillStyle = 'black';
        this.ctx.fillRect(x, canvasY, width, height);
    }

    renderBox(element) {
        const { stroke, width, height, x, y } = element;
        // PPLA: Y é medido da parte INFERIOR
        const canvasY = this.labelHeight - y - height;
        this.ctx.strokeStyle = 'black';
        this.ctx.lineWidth = stroke;
        this.ctx.strokeRect(x + stroke / 2, canvasY + stroke / 2, width - stroke, height - stroke);
    }

    // =====================================
    // STATUS E UI
    // =====================================
    updateStatus() {
        const statusDot = document.getElementById('status-dot');
        const statusText = document.getElementById('status-text');
        const elementCount = document.getElementById('element-count');
        const parsedInfo = document.getElementById('parsed-info');

        elementCount.textContent = this.elements.length;

        if (this.elements.length > 0) {
            statusDot.className = 'status-dot';
            statusText.textContent = `${this.elements.length} elemento(s) renderizado(s)`;
        } else if (this.parsedCommands.length > 0) {
            statusDot.className = 'status-dot warning';
            statusText.textContent = 'Comandos parseados, sem elementos visuais';
        } else {
            statusDot.className = 'status-dot';
            statusText.textContent = 'Aguardando comandos...';
        }

        // Atualizar info de comandos parseados
        if (this.parsedCommands.length > 0) {
            parsedInfo.innerHTML = this.parsedCommands.map(cmd => `
                <div class="parsed-line">
                    <span class="parsed-type ${cmd.type}">${cmd.type.toUpperCase()}</span>
                    <span>${cmd.desc}</span>
                </div>
            `).join('');
        } else {
            parsedInfo.innerHTML = '<div style="color: var(--text-secondary);">Os comandos parseados aparecerão aqui...</div>';
        }
    }
}

// =====================================
// FUNÇÕES GLOBAIS
// =====================================
let simulator;

document.addEventListener('DOMContentLoaded', () => {
    simulator = new PPLASimulator('label-canvas');
});

function renderLabel() {
    simulator.parseAndRender();
}

function clearCanvas() {
    simulator.clearCanvas();
    document.getElementById('ppla-input').value = '';
    simulator.updateStatus();
}

function changeZoom(delta) {
    simulator.setZoom(simulator.zoom + delta);
}

function toggleReference() {
    const panel = document.getElementById('reference-panel');
    const overlay = document.getElementById('overlay');
    panel.classList.toggle('open');
    overlay.classList.toggle('show');
}

function downloadLabel() {
    const canvas = document.getElementById('label-canvas');
    const link = document.createElement('a');
    link.download = 'etiqueta-ppla.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
}

// Copiar comando printf para o terminal
function copyPrintfCommand() {
    const input = document.getElementById('ppla-input').value;
    
    if (!input.trim()) {
        alert('Digite os comandos PPLA primeiro!');
        return;
    }
    
    // Converter o texto para formato printf
    // Manter \x02, \x0D, etc. como estão
    // Substituir quebras de linha por nada (já devem ter \x0D)
    let printfContent = input
        .split('\n')
        .map(line => line.trim())
        .filter(line => line)
        .join('');
    
    // Criar comando printf completo
    const printfCommand = `printf '${printfContent}' | lpr -P SUA_IMPRESSORA -l`;
    
    // Copiar para clipboard
    navigator.clipboard.writeText(printfCommand).then(() => {
        alert('Comando copiado!\n\nSubstitua SUA_IMPRESSORA pelo nome da sua impressora.\n\nExemplo:\nprintf \'...\' | lpr -P ARGOX204 -l');
    }).catch(err => {
        // Fallback para navegadores sem suporte a clipboard
        const textarea = document.createElement('textarea');
        textarea.value = printfCommand;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        alert('Comando copiado!\n\nSubstitua SUA_IMPRESSORA pelo nome da sua impressora.');
    });
}

function loadExample() {
    // =====================================================
    // FORMATO PPLA CORRETO PARA ARGOX OS-214 (TESTADO)
    // =====================================================
    // 
    // ESTRUTURA BÁSICA DE UMA ETIQUETA:
    //   \x02L\x0D          - STX + L + CR (inicia modo label)
    //   [comandos]         - comandos de label (SEM STX!)
    //   E\x0D              - E + CR (finaliza e imprime)
    //
    // COMANDO DE TEXTO: nfhwYYYYXXXXDATA\x0D
    //   n = rotação: 1=0°, 2=90°, 3=180°, 4=270°
    //   f = fonte: 1-9 (tamanho cresce com número)
    //   h = multiplicador horizontal: 1-9
    //   w = multiplicador vertical: 1-9
    //   YYYY = coordenada Y (linha vertical) em dots, 4 dígitos
    //   XXXX = coordenada X (coluna horizontal) em dots, 4 dígitos
    //   DATA = texto a imprimir
    //
    // COMANDO DE BARCODE: ntWNhhhYYYYXXXXDATA\x0D
    //   n = rotação: 1-4
    //   t = tipo: A/a=Code39, E/e=Code128, F/f=EAN13
    //   W = largura barra larga (2-9)
    //   N = largura barra fina (1-9)
    //   hhh = altura do barcode em dots (3 dígitos)
    //   YYYY = coordenada Y, 4 dígitos
    //   XXXX = coordenada X, 4 dígitos
    //   DATA = dados do código de barras
    //
    // =====================================================
    // FORMATO PPLA PARA ARGOX OS-214
    // =====================================================
    // \x02L\x0D           = Início do modo etiqueta
    // KW0320\x0D          = Largura da etiqueta (320 dots = 40mm)
    // Q0320,024\x0D       = Altura da etiqueta (320 dots) + gap (24 dots = 3mm)
    // [conteúdo...]       = Comandos de texto, barcode, etc.
    // E\x0D               = Fim da etiqueta
    //
    // Etiqueta 40mm x 40mm (320 x 320 dots @ 203 DPI)
    const example = `\\x02L\\x0DKW0320\\x0DQ0320,024\\x0D121100301300017MINHA EMPRESA\\x0D131100030110001512345678\\x0D12110030095001518 chars per li\\x0D12110030080001518 chars per li\\x0D12110030065001518 chars per li\\x0D12110030050001518 chars per li\\x0D12110030035001518 chars per li\\x0D4D9400000200170123456789012\\x0D131100300100015R$ 1.299,00\\x0DE\\x0D`;
    
    // Atualizar dimensões da etiqueta para 40mm x 40mm (igual ao código Go)
    document.getElementById('label-width-mm').value = 40;
    document.getElementById('label-height-mm').value = 40;
    document.getElementById('label-width').value = 320;
    document.getElementById('label-height').value = 320;
    simulator.labelWidth = 320;
    simulator.labelHeight = 320;
    simulator.initCanvas();
    
    document.getElementById('ppla-input').value = example;
    simulator.parseAndRender();
}
