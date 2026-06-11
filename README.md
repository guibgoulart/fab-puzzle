# FaB Puzzle Lab

Puzzles de **Flesh and Blood TCG** no estilo "puzzle de xadrez": você recebe um
game state (mão, arsenal, equipamento, cemitério/deck preparados) e precisa
encontrar a linha de **dano máximo** em um único turno.

Primeiro cenário: **Katsu, the Wanderer** com mão perfeita contra um oponente
que não bloqueia. Recorde do otimizador: **90 de dano** (vida inicial: 40).

## Como jogar

Abra `index.html` no navegador (não precisa de servidor). Clique nas cartas
para jogá-las; modais aparecem para cada escolha (pitch/pagamento, reveals,
gatilhos do Katsu/Bonds/Lynx/Mask, nomes do Retrace the Past, X do Lord of
Wind). Botões: desfazer, reiniciar e editor de cenário (JSON).

Convenções do v1:

- Todos os ataques acertam; o oponente não defende.
- "Reveals perfeitos": você escolhe o que está no topo do deck — justificável
  in-game porque **Rushing River** compra X e devolve X ao topo em qualquer ordem.
- Máximo de 3 cópias por carta única (nome + cor de pitch), orçamento global
  compartilhado entre mão/arsenal/deck/cemitério.
- Become the Bottle (`permitirBtB`) vem desabilitada: a carta só existe como
  impressão japonesa (JA_PEN037) e não consta no banco canônico
  ([the-fab-cube/flesh-and-blood-cards](https://github.com/the-fab-cube/flesh-and-blood-cards)).

## Otimizador (`katsu_sim.py`)

Busca (DFS com poda/memoização + beam search) sobre o mesmo modelo de regras
para descobrir o recorde de cada cenário:

```
python katsu_sim.py            # varredura rasa de mãos/arsenais/equipamentos
python katsu_sim.py deep 89    # busca profunda nos melhores starts (seed = piso conhecido)
python katsu_sim.py beam 4000  # beam search (largura 4000)
```

O recorde de 90 usa: 3x Ancestral Harmony + Whelming amarelo (mão), Gustwave of
the Second Wind (arsenal), Pouncing Lynx, Heartened Cross Strap, Tiger Stripe
Shuko, Breeze Rider Boots. Linha: Harmony×3 banindo 2 Bonds + Whelming →
GSW → Bonds → GSW → Retrace("Surging Strike") → Whelming → Bonds →
Surging → Whelming → Retrace("Rushing River") → Flood×3 → Fluster Fist.

Nota de regra que invalida linhas ingênuas: o gatilho de busca do **Bonds of
Ancestry é parte do combo** — só dispara se um *Gustwave* foi o último ataque.

## Imagens

Artes servidas pelo CDN público do [Talishar](https://github.com/Talishar/Talishar)
(`images.talishar.net`). Tempest Palm Gustwave (SUP246) e Become the Bottle
ainda não têm imagem lá — caem no fallback de texto.

## Roadmap

- Oponente com mão/bloqueios configuráveis (defense reactions).
- Editor visual de cenários + biblioteca de puzzles com recordes.
- Mais heróis. Dados de cartas via the-fab-cube / @flesh-and-blood/cards.
