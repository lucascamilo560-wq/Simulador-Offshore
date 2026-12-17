# Referências do modelo PSV Santos Supporter — 17/12/2026

## Identificação e escala

O catálogo oficial da Edison Chouest, página 25, agrupa Santos Supporter, Santos Supplier, Santos Scout, Santos Service, Santos Solution, Santos Sailor, MS Virgie e Norbert Bouziga sob o mesmo perfil de OSV de 280 × 60 × 24 pés (dimensões nominais de família; não são necessariamente as dimensões individuais de cada casco).

Santos Supporter: IMO 9530175, ano 2009, estaleiro Navship/Navegantes, LOA 84,73 m e boca 18,29 m. Porte bruto publicado: 4.759 t, não confundir com capacidade de carga de convés. A placa de características enviada pelo colaborador a bordo também mostra LOA 84,73 m, boca 18,29 m, pontal 7,32 m, calado de linha de carga ~5,87 m e borda livre ~1,45 m. Valores da placa servem à representação gráfica e não são critérios operacionais do jogo. As dimensões de elementos particulares não foram verificadas.

## Referências públicas prioritárias

- [Catálogo oficial Chouest, página 25](https://chouest.com/flipbook/documents/doc1/pdf/full.pdf#page=25): perfil e agrupamento de embarcações. 
- [Santos Supporter em prova de mar, 2009 — ShipSpotting, foto de Renan Raul](https://www.shipspotting.com/photos/1030897?navList=gallery): vista externa e dimensões específicas.
- [Foto da embarcação — Maritime Optima](https://api.maritimeoptima.com/vesselpictures/9530175) (crédito Renan Raul); [ficha](https://maritimeoptima.com/public/vessels/pages/imo:9530175/mmsi:710002460/SANTOS_SUPPORTER.html).
- [Porto de Angra dos Reis, Plano Mestre, capa](https://www.gov.br/portos-e-aeroportos/pt-br/centrais-de-conteudo/pm01-pdf/@@display-file/file#page=1): foto da proa do Santos Supporter.
- [Santos Sailor e Santos Scout, fotografia de estaleiro — Poder Naval](https://www.naval.com.br/blog/2016/03/22/construcao-naval-em-santa-catarina-um-parecer-fotografico/), [imagem](https://www.naval.com.br/blog/wp-content/uploads/2016/03/santos-sailor-9530072-PPYI-hull114-4764dwt-santos-scout-9530187-PPYQ-hull116-4764dwt-2-c%C3%B3pia.jpg).
- [Santos Supplier, fotografias e características — Santos Shiplovers](https://santosshiplovers.blogspot.com/2014/10/psv-santos-supplier-ppts-1a-escala-no.html). As dimensões desse navio não devem substituir as do Supporter.
- [Santos Scout em dique seco — referência pública de 2023](https://www.linkedin.com/posts/nogueiralm_probabably-one-of-the-great-sides-of-altave-activity-7116856755581517825-b71L).
- [Santos Supporter — Ijetty](https://osv.ijetty.com/Vessel/santos-supporter/) confirma DP2 e comprimento; campos vazios/zero não representam ausência real de equipamentos.
- [Catálogo Tubacex, página 7](https://www.tubacex.com/wp-content/uploads/2024/06/CAT_OCTG.pdf#page=7): foto externa noturna identificada como Santos Supporter.

Usar fotografias e planos apenas como referência visual, não incorporar arquivos de terceiros, logotipos, fotografias privadas ou plantas originais ao jogo. Não publicar material interno do usuário. Não presumir que todos os navios da família têm equipamentos e interiores idênticos.

## Auditoria do protótipo 0.8.8b

No arquivo core.js, playerHull vai de z=-29 a z=34: 63 m por 18 m. Para 84,73 m, falta 21,73 m no comprimento; proporção comprimento/boca atual 3,50, real 4,63. A boca está aproximadamente correta. O modelo de estiva, marcações, cabos, circulação e suas posições de câmera usam coordenadas do casco antigo. Em render.js, topo principal a 3 m e walkLevels [3.30,5.73,8.16,10.59]; estrutura simplificada, não alturas verificadas. Não confundir o topo visual sobre a água com o pontal medido da quilha.

## Diretriz de reconstrução, antes de texturas

- Modelo original em metros com perfil, vistas de vante/ré, BB e BE, silhueta do casco e posição da casaria ajustados às fotos e desenhos. Escalar comprimento sem esticar contêineres, pessoas, larguras dos corredores ou estruturas.
- Estrutura informada pelo marítimo: convés principal de trabalho; Deck 1 com camarotes da tripulação, corredores externos, área de salvatagem, guindastes e proa; Deck 2 dos oficiais; Deck 3 passadiço. Cobertura apenas sobre setores apropriados, sem interferir no envelope das lanças. Bote em berço, não carga suspensa. Layout interno ainda aproximado.
- Reconstruir o convés de cargas, corredor central, baias, manifold, bordas, escadas com patamares, guarda-corpos, mastros, antenas e consoles vante/ré segundo os pontos de referência. Confirmar posição e dimensões em vistas de vários ângulos. Não inventar número de baias, área útil certificada ou capacidade real.
- Usar o mesmo sistema métrico para mesh visual, polígono de colisão, docagem/gavetas, DP, posicionamento de cargas, câmeras e navegação a pé; testar colisões, estiva, mooring e todas as rotas ao corrigir o casco.
- Aprovar silhueta do protótipo com vistas ortogonais simples antes de renderizar texturas, desgaste e iluminação. Continuar compatibilidade celular/offline.
- Priorizar fotos públicas de casco inteiro e vistas do vídeo de bordo para detalhes. Caso enviado novo material pelo colaborador, solicitar apenas referências autorizadas; não exigir plantas confidenciais.

Esta revisão é de pesquisa e projeto, não alteração da física nem atualização de gameplay. Informação exclusivamente para entretenimento, não documento de arquitetura naval/treinamento operacional.
