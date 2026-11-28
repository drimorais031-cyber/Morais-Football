# Morais Football

Versão consolidada do jogo mobile 3D.

## Fonte oficial
A versão publicada e o código principal ficam sincronizados nas branches `gh-pages`, `main` e `v1-modular-3d`. Todas apontam para a mesma versão consolidada. Não editar nem publicar uma cópia antiga separada.

## Entrada do jogo
- `index.html` carrega `src/main.js`.
- `src/scene.js` monta o estádio e os 10 jogadores (5 contra 5).
- `assets/morais-player.glb` é o modelo 3D articulado.
- `assets/morais-intro.mp4` é a abertura.
- `src/ai.js`, `src/physics.js`, `src/controls.js` e `src/match.js` cuidam da IA, bola, controles e partida.

O antigo `game.js` monolítico foi removido para impedir que a versão anterior volte a ser carregada.
