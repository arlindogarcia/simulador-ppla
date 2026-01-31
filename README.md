# Simulador PPLA - Gerador de Etiquetas

Emulador de comandos PPLA (Printer Programming Language A) que renderiza etiquetas em tempo real no navegador.

## Funcionalidades

- **Renderização em tempo real**: A etiqueta é atualizada automaticamente conforme você digita
- **Suporte a comandos PPLA**:
  - Comandos de texto com rotação, fontes e multiplicadores
  - Códigos de barras (Code 39, Code 128, EAN-13, EAN-8, Interleaved 2 of 5)
  - Linhas e caixas (retângulos)
  - Comandos de sistema (L, E, KW, Q)
- **Configuração de etiqueta**: Ajuste largura, altura e DPI
- **Zoom**: Amplie ou reduza a visualização da etiqueta
- **Download**: Exporte a etiqueta como imagem PNG
- **Referência integrada**: Documentação completa dos comandos PPLA

## Uso

1. Abra `index.html` no navegador
2. Digite os comandos PPLA no editor
3. A etiqueta será renderizada automaticamente

## Formato dos Comandos PPLA

### Comando de Texto
```
nfhwyyyyxxxxDATA<CR>
```

| Campo | Tamanho | Descrição |
|-------|---------|-----------|
| n | 1 | Rotação: 1=0°, 2=90°, 3=180°, 4=270° |
| f | 1 | Fonte: 0-9, A-Z |
| h | 1 | Multiplicador horizontal: 1-9 |
| w | 1 | Multiplicador vertical: 1-9 |
| yyyy | 4 | Coordenada Y (linha) |
| xxxx | 4 | Coordenada X (coluna) |
| DATA | var | Texto a imprimir |

**Exemplo:**
```
182200100050TITULO
```
- Rotação 1 (0°), Fonte 8 (grande), Multiplicador 2x2, Y=100, X=50, Texto="TITULO"

### Comando de Código de Barras
```
ntbbbhwyyyyxxxxDATA<CR>
```

| Campo | Tamanho | Descrição |
|-------|---------|-----------|
| n | 1 | Rotação: 1-4 |
| t | 1 | Tipo: A=Code39, C=Code128, E=EAN-13 |
| bbb | 3 | Altura do código em dots |
| h | 1 | Largura barra estreita: 1-9 |
| w | 1 | Razão largo/estreito: 0-9 |
| yyyy | 4 | Coordenada Y |
| xxxx | 4 | Coordenada X |
| DATA | var | Dados do código |

### Comando de Linha
```
LOwwwwhhhhyyyyxxxx
```

### Comando de Caixa
```
Xswwwwhhhhyyyyxxxx
```

### Comandos de Sistema
- `L` - Inicia modo de formatação de etiqueta
- `E` - Finaliza e imprime a etiqueta
- `KWxxxx` - Define largura da etiqueta
- `Qxxxx,yyyy` - Define altura e gap

## Fontes Disponíveis

| ID | Tamanho (dots) |
|----|----------------|
| 0 | 12x20 |
| 1 | 8x12 |
| 2 | 10x16 |
| 3 | 14x22 |
| 4 | 18x26 |
| 5 | 24x32 |
| 6 | 14x19 (OCR-A) |
| 7 | 14x19 (OCR-B) |
| 8 | 50x70 |
| 9 | 18x30 |

## Exemplo Completo

```
L
182200100050TITULO
141100350050Subtitulo da Etiqueta
121100600050Data: 30/01/2026
1E08021502000100789012345678
LO04500002018000050
121101850050Preco: R$ 149,90
E
```

## Tecnologias

- HTML5 Canvas
- JavaScript (Vanilla)
- CSS3

## Baseado na Documentação

PPLA Programmer's Manual - Mercury Series
