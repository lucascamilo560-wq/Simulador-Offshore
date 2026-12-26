# Simulador Offshore
Simulador original, 3D, offline-first, para navegador desktop e Android. Alpha experimental, sem homologação ou finalidade de navegação real.

## Executar
Baixe o repositório completo, abra index.html em um navegador com WebGL. Para instalação PWA e cache offline, sirva a pasta por HTTPS ou localhost (por exemplo, `python3 -m http.server 8000`). Salve o progresso localmente; não há pagamentos reais, servidor ou conta.

## Visão de produto
- Operação contínua PSV: chamada da base, manifesto, entrada no canal, atracação, cargas, destinos offshore, DP, transferência e retorno.
- Carreira independente de convés, máquinas e passadiço, com experiência e tarefas simuladas.
- Futuro: interiores 3D caminháveis, manutenção interativa, controles azimutais independentes, radar/AIS/ECDIS, comunicação VHF, multiplayer opcional, portos modelados individualmente, sistemas de segurança, relatórios e ligação opcional ao BordoAi (sem misturar tempo de embarque virtual e real).
- A referência MK Naval Maritime inspirou a ideia geral de exercícios especializados, não foi copiado código, arte ou interface.
- Cenários compactos, nomes reais somente como referências; limites e física são abstrações de jogo, não orientação operacional.

### Alpha 0.1
Abra `offshore-offline.html` localmente para teste sem instalação. O arquivo único inclui todo o motor e modelos 3D. A versão modular é `index.html`. Use o botão GUIAR para assistência de aproximação, DP para fixar posição, ferro para preparar/fundear, manifesto para verificar volumes e carreira para ordens por posto. O teste automatizado da campanha usa `node tests/core.test.js`. O cenário não reproduz as dimensões reais do Açu, nem hidrodinâmica validada. Sem APK, interiores caminháveis, multiplayer ou pagamentos reais nesta versão.

## Alpha 0.2 — Passadiço e propulsores independentes
O jogo abre no novo passadiço 3D original. Use AZIMUTAL para alternar para governo convencional. Cada propulsor possui direção de -180° a +180° e empuxo independente 0–100%. Em modo azimutal, as forças e os momentos modificam a velocidade longitudinal, lateral e a guinada. DP, GUIAR e NEUTRO desligam os comandos independentes; o propulsor indisponível não gera empuxo. Modelo simplificado de jogo, sem validação profissional. As câmeras externas, convés e manifold continuam disponíveis.

Testes: `node tests/core.test.js` testa a campanha e as manobras; `node tests/ui.test.cjs` testa a inicialização e os comandos em DOM/Canvas simulados (não substitui teste em navegador real).


## Alpha 0.3 — manobra sob seu controle

- Câmera inicial na proa, com seis perspectivas selecionáveis, missão recolhível e carta esquemática opcional.
- Joystick de toque com guinada e empuxo momentâneo, manete persistente com avante e ré, e neutro com desaceleração por inércia.
- Propulsores independentes disponíveis em AZ; atracação exige aproximação, alinhamento, redução de velocidade e confirmação.
- Piloto de rumo ajustável; piloto de rota apenas no trânsito offshore, encerra em torno de 65 m do alvo, sem DP ou atracação automática.
- Cargas tridimensionais no convés e no destino, animação em três fases com lança, cabo, gato e lingadas; representação estilizada.
- Progresso e campanha locais, funcionamento offline após instalação em cache e versão HTML autônoma.
- Física e limites operacionais são simplificados, fictícios e não servem para treinamento real.

## Alpha 0.4 — navegação e aproximação sob comando manual

- Mapa fictício em metros, com 670 MN até a primeira unidade e outras a 2, 5 e 10 MN. Os nomes, portos e dimensões não são cartas reais.
- Manete vertical persistente de −100% a +100%, propulsores individuais 000–360° e atalhos manuais de direção; SOG, HDG, COG e indicação de deriva. Comandos bloqueados quando amarrado, fundeado, mangote conectado ou máquinas indisponíveis.
- Piloto de **proa** apenas: nenhuma seleção automática de destino, aceleração, desaceleração ou correção da derrota; corrente variável altera COG. A carta permite medir um rumo, sem engajar o piloto.
- Tráfego de embarcações simulado com movimentos independentes, representação 3D, contatos e avaria. Não há desvio automático.
- Zona de acesso offshore de 500 m, confirmação por rádio simulado, visualização da faixa de 250 m e posição de trabalho lateral em DP. A aproximação não é automatizada; limites, autorização e distância dos modelos são abstrações do jogo.
- Tempo físico e relógio coerentes: até ×1800 em trânsito; limite de ×20 em manobra próxima quando não em DP, fundeado ou amarrado. O relógio não muda a manete.
- Modo Treino preserva a campanha local; teste de manobras sem alterar XP/cargas. Saves 0.3 migrados para as novas posições.
- Testes de regressão incluem azimutais em todas as direções, piloto/deriva, escalas em MN, autorização e contato com tráfego. Modelagem e física continuam simplificadas.

## Alpha 0.4.1 — correção de comando e movimento
- A manete vertical mantém a potência selecionada; o joystick é exclusivamente de guinada. A propulsão lateral continua disponível nos botões BB/BE. Um pequeno toque vertical no joystick nunca altera avante/ré.
- Toque/arrasto da manete com captura do ponteiro e suporte ao controle nativo por teclado.
- Contato com a geometria continua bloqueando entrada na estrutura, mas permite recuar de um casco previamente sobreposto, sem zerar permanentemente a manete.
- SOG/COG calculados pelo deslocamento efetivo; contador da distância percorrida e esteira visual indicam movimento.
- Treino começa com manete e joystick para testar imediatamente. Cache versionado, navegação online atualizada com fallback offline.
- Testes adicionais reproduzem o conflito manete/joystick e a saída em ré de uma sobreposição anterior.

## Alpha 0.4.2 — colisões, câmera e aceleração de tempo
- Casco do jogador e cascos do tráfego usam os mesmos contornos convexos dos modelos 3D na detecção de contato. Ambas as movimentações e a guinada são testadas em cada subpasso; a outra embarcação aguarda afastamento no ponto de contato. Uma única ocorrência é registrada enquanto durar o contato.
- Sobreposições antigas com o tráfego são corrigidas ao carregar um save, mantendo posição e progresso do jogador. O tráfego não é removido da rota; seu relógio individual é retardado até que possa continuar.
- A visão externa acompanha a posição sem acompanhar a proa, com enquadramento mais amplo em telas estreitas. Arrastar muda o ângulo. A esteira usa posições efetivamente percorridas e a espuma dos propulsores distingue a direção do comando manual/azimutal. Modelo visual e dinâmica ainda simplificados.
- Botão de tempo no cabeçalho abre seletor direto ×1, ×5, ×20, ×60, ×120, ×600 e ×1800 com exemplo de duração; mostra a aceleração efetiva e o relógio no celular. Aceleração não modifica potência, proa ou velocidade instantânea. No trânsito, limita a ×60 dentro de 1,5 MN e a ×5 dentro de 750 m ou ao guinar manualmente; colisão retorna a ×1. DP, amarração e fundeio continuam permitindo avanço do relógio das tarefas (com colisões verificadas em subpassos).
- Regressões cobrem colisão frontal em aceleração, colisão por tráfego contra casco fundeado, avaria única, recuo, recuperação de save, câmera fixa e seletor de tempo.

## Alpha 0.5 — convés, proa e coordenação offshore
- Proa remodelada com geometria afilada, pintura de convés, borda, molinetes, cabeços, escotilha e correntes. O fundo WebGL é um shader opaco de céu e oceano que cobre a tela inteira (sem depender do recorte do plano do mar); câmera e modo software compartilham os modelos. Perda de contexto WebGL faz a aplicação tentar mudar para o renderizador por software.
- Câmera do convés gira 360° horizontalmente, olha para cima/baixo, e acompanha o içamento até o jogador arrastar para assumir a visão.
- Içamento em 22 segundos de exibição: descida do gato, engate das lingadas, subida, giro de lança, descida da carga, desengate e recolhimento. Marinheiros originais articulados, cabos e lança animada. A carga só muda de estado quando o ciclo termina; cancelar ou perder as condições de jogo preserva a origem.
- Relógio de serviços e navegação separados enquanto em DP, amarrado ou fundeado: a transferência e as tarefas podem avançar ×1800, mantendo o mar/tráfego em ×1. Durante içamento, ambos ×1. Em trânsito continuam usando a mesma escala efetiva. HUD diferencia as escalas.
- VHF chama na faixa externa. Teste de deriva dura 60 segundos de navegação simulada (até ×5), mede deslocamento com comandos neutros e é interrompido por manobra, contato, perda de máquinas ou saída da faixa de teste. O jogador informa o relatório, recebe e confirma uma ordem fictícia de bordo e guindaste de vante/ré. O alvo verde, a carta, a carga e o mangote respeitam essa atribuição. Quatro guindastes por unidade e carta de manobra 1 km.
- Saves antigos já engajados em uma operação offshore preservam a posição anterior e a ordem de serviço. Progresso, manifesto e carreira mantidos. Regressões verificam fluxo completo, teste cancelado, medidas, atribuição, içamento transacional e clocks independentes.
- Simulação de jogo, não procedimento real ou treinamento homologado; modelos, pessoas e física simplificados.

## Alpha 0.5.1 — bow e stern thrusters
- Painel recolhível THRUSTERS no comando convencional e THR no azimutal. Manetes transversais independentes de −100% (BB) a +100% (BE), zero individual e conjunto. Ao recolher o painel, ambos voltam a zero. Atalhos momentâneos BB/BE aplicam os dois propulsores juntos.
- Empuxos iguais para o mesmo bordo produzem translação; sentidos opostos geram guinada. Podem ser combinados com a manete principal ou azimutais. A resposta tem inércia, perda de eficiência em velocidade longitudinal e espuma lateral no cenário. Os coeficientes são fictícios, sem validação hidrodinâmica.
- DP, piloto e neutro zeram os comandos transversais; o comando manual desengaja DP/piloto, cancela o teste de deriva e limita o tempo de navegação a ×5. Avarias individuais disponíveis em Máquinas; DP exige os quatro propulsores disponíveis nesta simplificação de jogo. Save anterior preservado, comandos transversais restaurados em neutro.

## Alpha 0.6 — Porto do Açu geográfico (T2)
- Cena original estilizada construída a partir de uma extração **estática dos dados geográficos** do OpenStreetMap: contorno da costa e do canal, molhes, terminais industriais, 288 contornos de edificações, vias e 23 sinais náuticos mapeados. Modelos tridimensionais construídos no motor do jogo, sem imagens ou malhas do Google.
- A mesma geometria alimenta terreno 3D, carta local com escala e latitude/longitude e colisões do casco com terra/molhes. A projeção métrica leste/norte é local, com proa do berço aproximada pelo trecho de cais mapeado; as unidades offshore e a viagem entre elas permanecem fictícias. O relevo é plano, as alturas e depósitos/guindastes decorativos são aproximações de jogo. Não há batimetria, sondagens oficiais, levantamento certificado ou atualização automática.
- Treino no Porto do Açu T2 em Configurações, ou abra `offshore-offline.html?v=060&porto=1` para explorar a entrada com carta inicial aberta, sem alterar a viagem. O modo campanha começa fora dos molhes. Saves próximos ao berço são adaptados à nova geometria, mantendo cargas e XP.
- A base local é armazenada no arquivo `acu-map.js` e embutida no HTML offline. O banco geográfico derivado `data/acu-geo.json` é publicado sob ODbL 1.0, com atribuição visível e script gerador; veja `data/ACU-LICENSE.md`. Não incorpora cartas raster/ENC da DHN e não serve à navegação real.

### Alpha 0.6.1
Treino independente de atracação junto ao cais: `offshore-offline.html?v=061&porto=2`. A opção `porto=1` preserva o exercício de entrada desde o mar. Treino local permite preparar ferro, amarrar e desamarrar sem tocar na campanha; rótulos da carta local possuem supressão de colisões.

### Alpha 0.7.0 — Cabos de amarração e painel móvel
- Atracação manual, DP disponível na aproximação, quatro cabos ilustrativos persistentes entre cais e casco. O comandante e demais postos supervisionam a tripulação NPC; moço/marinheiro de convés iniciam cada ação individualmente. Somente após os quatro cabos o estado muda para AMARRADO; na campanha o carregamento vem antes da desamarração.
- Durante a amarração automática os propulsores transversais podem ajustar o casco lateralmente em uma janela restrita do berço, com limites de colisão; durante a desamarração e quando amarrado, propulsão bloqueada. É uma abstração de jogo, não simulação quantitativa de tensão, força de defensas ou procedimento real.
- Cabos em 3D, tripulantes com movimento, cabeços, defensas, marcações e equipamentos do convés; câmeras externa e do marinheiro. Nenhum cabo no DP da plataforma.
- No celular, painéis compactos nas extremidades, THR recolhível e **Ver / Controles** para ampliar a visão. O neutro permanece acessível na vista livre; o comando da manete permanece até o jogador alterá-lo.
- Teste independente no berço: `?porto=3&posto=11` (comandante) ou `?porto=3&posto=1` (marinheiro), sem alteração da viagem salva. Não inclui carga nesse treino específico. O HTML independente continua sem dependências remotas.

### Alpha 0.8.0 — Passadiço e navegação geográfica
- Dois postos de comando (vante/ré), câmera livre 360° em ambos, instrumentos, janelas, consoles, acessórios do convés e cascos originais estilizados. O passadiço é uma interpretação de PSV, não uma reprodução verificada do Santos Supporter.
- Catálogo estático de 75 instalações das bacias de Campos, Santos e Espírito Santo, a partir dos dados abertos ANP de novembro/2026 publicados em 02/12/2026: https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/arquivos/arquivos-fase-de-desenvolvimento-e-producao/lpo/dados-abertos-plataformas-operacao.csv/view . Coordenadas reais na projeção aproximada do jogo; modelos genéricos por tipo. A campanha utiliza P-25 e P-31; outros destinos permitem explorar, e apenas as unidades do roteiro têm interação operacional implementada.
- Seleção de destino por nome ou toque na carta; pontos intermediários, distância e rumo do próximo ponto, distância total, escalas locais e regional, marcador 3D sobre o destino. Sugestão de passagem pelo canal **do cenário** e ponto de espera virtual offshore. A opção de usar rumo no piloto abre a configuração de proa; não existe seguimento automático dos pontos nem aceleração automática do manete.
- Treino independente de navegação: `?rota=1`; aproximação: `?aproximacao=1`; vista de ré: `?porto=2&vista=re`. Não alteram a campanha. Saves anteriores são migrados para as novas coordenadas mantendo carga e XP.
- A carta é para entretenimento, não uma carta náutica oficial; costa detalhada somente no Açu T2, sem sondagens e sem garantia de segurança de navegação. Não há redistribuição de cartas DHN ou malhas Google. Os dados, modelos e lógica estão incorporados no HTML standalone offline.

### Alpha 0.8.1
A derrota sugerida verifica segmentos contra o casco e os polígonos costeiros do cenário. Para destinos que exigem atravessar a costa a partir da saída dos molhes, acrescenta um ponto mais afastado no mar. O retorno usa o canal em sentido inverso. Testes de ida e volta para as 75 instalações. O primeiro e o último trecho junto ao berço são deslocamentos laterais manuais, não ordens de guinada. Essa checagem não substitui cartas oficiais nem planejamento real de navegação.

### Alpha 0.8.2 — Aproximação, distância e VHF
- Missão, VHF e carta usam a mesma distância horizontal entre a referência do PSV e o centro geográfico da instalação. O waypoint de espera (opcional) e o ponto de DP são exibidos separadamente. Uma seta neon identificada pelo código da unidade permanece projetada sobre a estrutura real do jogo; nunca aponta para o waypoint de espera. O círculo verde volta a indicar somente o berço ou, offshore, a posição de DP confirmada.
- O VHF para deriva fica disponível a até 2 MN da unidade. O jogador escolhe onde fazer o teste dentro dessa faixa e fora dos 500 m (com os demais critérios de simulação satisfeitos). Entrada antes da autorização gera ocorrência; não há piloto automático nem barreira invisível. Relatório e autorização devem ser enviados na área externa; o resultado medido é necessário para confirmar a ordem. Se a derrota terminava no waypoint de espera, ela passa a apontar para a posição de trabalho confirmada, sem engajar piloto nem manete.
- Treino independente inicia a 1.000 m da P-25, voltado para a unidade: `?aproximacao=1`. Parâmetro opcional `&dist=1852` inicia a uma milha náutica; 700 e 800 também podem ser usados. O jogo usa geometria e critérios simplificados; não é equipamento/procedimento operacional certificado.

### Alpha 0.8.3 — Escala de realismo e vida no mar
- Materiais e soldas do casco, detalhes de proa, convés, equipamentos e passadiço; três tipos de tráfego visual; marinheiros com ciclo de caminhada; plataformas/FPSO com tubulações e estruturas adicionais; vegetação, fachadas e equipamentos portuários.
- Oceano procedural com reflexo aproximado do céu, ondulações, brilho solar, espuma e neblina; nuvens procedurais, aves e peixes saltando em mar aberto. WebGL e fallback 3D por software. Sem assets externos nem cópia de jogos.
- Corredores de tráfego planejados com reserva de 850 m ao centro das 75 unidades; proteção adicional da embarcação autorizada na área de trabalho. Colisões em trânsito permanecem possíveis.
- `?visual=1` abre inspeção de treino em DP com ordem e carga pré-configuradas, sem alterar a campanha. `?porto=2` abre treino no cais.
- As formas e os materiais são aproximações originais e não equivalem a um jogo AAA ou a treinamento certificado. Performance depende do dispositivo.

### Alpha 0.8.4 — Porto do Açu, gavetas cobertas e passadiço
- Nove slips esquemáticos e navegáveis na B-Port (cinco livres, quatro ocupados no cenário). Os recortes da linha de costa são usados pela carta, pelo modelo 3D e pela física; embarcações estacionárias também bloqueiam o casco. Não é cartografia oficial.
- Galpões abertos de estrutura metálica, pontes rolantes, fenders/defensas, cabeços, escadas, iluminação, pátios, armazéns, tanques e margens. Geometria, numeração e dimensões ilustrativas inspiradas nas referências, não levantamento real.
- O cais define o bordo de atracação no treino: bombordo por padrão e boreste no exercício do slip 8; a marca é lateral, perto da defensa. Os quatro cabos funcionam em ambos os bordos; comandante coordena, marinheiro executa. O treino de berço convencional por boreste usa proa oposta, quatro cabos e os mesmos controles. Campanha preservada.
- Ciclo de dia/noite acompanha relógio simulado, água costeira mais abrigada e verde/azulada, sombra aproximada nas gavetas em WebGL; mostradores do passadiço respondem à proa, SOG, potência, thrusters e alvos do radar de jogo.
- Vista aérea: `?porto=4`. Treino de ré no slip 6 por BB: `?slip=6`; no slip 8 por BE: `?slip=8`; inspeção dentro da gaveta: `?slip=6&dentro=1`; turno noturno no passadiço: `?slip=6&noite=1&vista=re`; berço convencional BE: `?porto=2&bordo=BE`.
- Referências: B-Port, https://bport.com.br/servicos/; Porto do Açu, https://portodoacu.com.br/wp-content/uploads/2018/02/Porto_do_Acu_T-Mult.pdf. As ordens e números do jogo não são instruções operacionais reais. Render original procedural, sem modelos de GTA ou de outros simuladores.

### Alpha 0.8.5 — convés de trabalho e materiais

- Convés original inspirado nas fotos a bordo: tábuas escuras, juntas, áreas de aço, seis círculos numerados e marcas transversais; proa/convés/passadiço usam a mesma geometria de trabalho.
- Cargas offshore com corrugações, postes, ferragens, lingadas, contêiner refrigerado estilizado e cintas de amarração em 3D. Cintas aparecem somente enquanto a carga está a bordo e não está suspensa.
- Guarda-corpos, boias circulares, cabos, projetores e equipamentos no convés; modelo de tráfego tipo AHTS com guincho e rolete de popa. Marinheiros com detalhes de EPI.
- Materiais procedurais WebGL com grão, desgaste e reflexo; superfície de mar visual com alturas de onda, cristas e espuma. Iluminação do convés à noite também no modo de software.
- Qualidade automática, econômica, equilibrada ou alta; configuração local independente do progresso e da física. A cena de inspeção : `?conves=1` ou `?conves=1&noite=1`. É um modelo original estilizado, não uma réplica exata ou treinamento homologado.
- Correção 0.8.5b: renderizador de software com buffer de profundidade por pixel, evitando que grandes triângulos do casco ou dos guarda-corpos cubram as cargas e o piso. Resolução interna limitada conforme qualidade escolhida.

### Alpha 0.8.6 — Deck 2, salvatagem e acessórios

- Corredores laterais 3D: piso verde antiderrapante com linhas e setas, soleiras, portas estanques com sinalização, guarda-corpos, reforços da borda, tubulação e tomada de incêndio, cabo enrolado e escada de acesso.
- Estação de salvatagem visual com balsa cilíndrica, berço, cintas e um pequeno turco com lança, guincho, pistão, cabo, moitão e bote coberto por malha com dobras.
- Novo modelo de moitão/gato também usado nos içamentos de carga, com polia, eixo, destorcedor e trava; mantém a conexão previamente usada na animação.
- Projetores localizados no Deck 2 e reflexo no aço pintado no WebGL; luz local também na renderização por software.
- Câmeras novas `Corredor BB`, `Corredor BE` e `Salvatagem`, todas com visão 360° arrastável. Treino visual sem afetar a viagem: `?lateral=1&noite=1`, `?lateral=2&noite=1`, `?lateral=3&noite=1`. Retire `noite=1` para a luz do dia. Equipamentos são cenográficos, não um procedimento de salvatagem homologado.


### Alpha 0.8.7 — Todos os decks conectados e ordens variáveis

- Câmeras → A pé: WASD no computador, setas no celular e arrastar para olhar. Quatro escadas conectam convés principal, Deck 01, Deck 02 (corredores e proa elevada, salvatagem e guindaste de serviço BE), Deck 03 e Deck 04 (passadiço). Geometria e colisões compartilham o mesmo layout. Camarotes, áreas comuns, corredores e portas de passagem são aproximações originais; o Deck 03 é provisoriamente destinado aos oficiais.
- A bordo → Ordens de serviço variadas: carga cheia, parcial, urgente, backload, cimento e fundeio. Manifesto por baia e bordo, dimensões e pesos fictícios; ocupação geométrica sem sobreposição e corredor central livre. O jogador recebe a embarcação já carregada no início de cada cenário. Confirma a posição pela lógica existente de deriva, VHF e DP; entrega/recebe volumes individuais, retorna e descarrega ou aguarda fundeado. Cimento tem quantidade em toneladas e relógio acelerável, com interrupção por perda de posição. As ações de carga variáveis atualizam o modelo 3D, ainda sem animação de içamento individual; o tutorial mantém sua animação original.
- As ordens são cenários independentes, encadeados por uma nova chamada; a campanha principal não é sobrescrita. Nesta alpha, o progresso das ordens só permanece durante a sessão. Não é um plano de estiva, cálculo de estabilidade, procedimento de transferência ou reprodução dimensional certificada da embarcação.
- Atalhos para teste: `?andar=1&deck=0` (convés principal), `?andar=1&deck=2&noite=1` (Deck 02 à noite), `?andar=1&deck=4` (passadiço), `?servico=full` (convés cheio), `?servico=backload&perto=1` (coleta em treino próximo da unidade). 
- Testes automatizados incluem subida dos quatro lances, acesso a camarote/passadiço, estiva aleatória sem interseção, entrega, retorno e espera fundeado.


### Alpha 0.8.8 — Correção da casaria, salvatagem e proa

- Conforme a correção do usuário: convés principal de carga e três decks da casaria. Deck 01: camarotes da tripulação, corredor externo, guindastes e salvatagem; Deck 02: oficiais; Deck 03: passadiço. A proa elevada é contínua ao Deck 01 neste modelo. As entradas e as três escadas são caminháveis; os acessos e câmeras acompanham a geometria corrigida.
- Turcos/guindastes de serviço BB e BE sem cobertura sobre a área das lanças; bote coberto apoiado no berço, lingada recolhida e moitão em posição de descanso. Equipamentos cenográficos, sem movimento operacional desses turcos.
- Proa com molinetes, tambores, correntes com elos 3D, cabeços, limitação de caminhada pelos equipamentos, comandos locais, piso e luz de trabalho diurna/noturna. O arranjo é interpretativo, não levantamento da embarcação real; os interiores continuam aproximados.
- Teste direto: `?andar=1&deck=1&proa=1` e `?andar=1&deck=1&proa=1&noite=1`; camarotes `?andar=1&deck=1` e `?andar=1&deck=2`; passadiço `?andar=1&deck=3`. As numerações descritas nas versões anteriores foram superadas por esta correção.
- Nenhuma mudança na física da navegação, na campanha, nos manifestos variáveis ou na lógica de DP nesta revisão.

- 0.8.8a: câmera de inspeção da salvatagem afastada da lança, para enquadrar o bote e o turco sem cruzar a malha.
- 0.8.8b: lança de bombordo voltada para fora da casaria, com a ponta e o gato afastados do patamar superior.

### Alpha 0.9.0 — reconstrução do PSV

- Casco original inspirado na família do Santos Supporter, comprimento total **84,73 m** e boca **18,29 m** (antes: 63 × 18 m). Origem de simulação preservada, extensão pela popa e nova seção transversal. Pontal 7,32 m, calado de projeto 5,87 m e borda livre 1,45 m registrados como referência; a altura/carregamento em jogo ainda é ilustrativa.
- Convés principal mais longo, anteparas, reforços, defensas/ferragens, amarração, molinetes de proa, corrimãos, luzes de trabalho de popa; dez baias ilustrativas e estiva geométrica ampliada. Mantidos corredor central, níveis 01 tripulação, 02 oficiais e 03 passadiço. Pintura creme e laranja, painéis externos, vigias, cobertura, mastro e radares reconstruídos.
- Casco sólido e zonas de colisão atualizados; gavetas, cabos, câmeras, iluminação e esteiras revistos para as novas dimensões. Não é plano de construção, cálculo de estabilidade ou réplica certificada.
- Inspeção isolada da campanha: `?casco=1` (vista lateral), `?casco=1&cheio=1` (convés cheio), `?conves=1&noite=1` (convés noturno). Os modelos e a versão HTML offline continuam independentes de serviços e texturas externas.
- 0.9.0a: vidros externos inclinados com reflexos estilizados, omitidos no interior para preservar os campos de visão; inspeção exterior mais próxima.

### Alpha 0.9.1 — tempo variável e visibilidade

- Em **Configurações → Tempo e mar**, escolha tempo variável, mar calmo, vento e ondulação, chuva ou temporal. As frentes fictícias seguem o relógio de navegação. A ondulação continua depois da chuva. As rajadas alteram a inclinação das gotas e a espuma. O vento em nós é ilustrativo e não altera a física da deriva, o DP ou a corrente selecionada.
- Água, nuvens e sombras são geradas localmente. O modelo de iluminação aproxima reflexos, sombras da carga e superfície molhada. O modo por software usa uma versão simplificada dos efeitos.
- **PSV em navegação · entardecer** inicia um treino independente a 65% avante com carga variável. Toque em **Controles** para manobrar. Use **Voltar à viagem** para retomar a campanha. A câmera de convés fica à ré da escada.
- Atalhos de inspeção em navegador e no HTML offline — `?paisagem=1`, `?paisagem=1&clima=temporal`, `?conves=1&noite=1&clima=chuva`.

### Alpha 0.9.7 — campanha do Açu e cenário de Macaé

Abra **☰ → Campanha → Começar no F11** ou use `?campanha=1`. No passadiço do celular, expanda **Missão** para acessar o objetivo e a ação. O piloto mantém a proa selecionada. A derrota da carta não executa curvas nem para o PSV.

1. Receba a lancha no F11, acompanhe a rendição, ice os bags de rancho e manutenção e retire os resíduos.
2. Suspenda, atraque no T2, desembarque o backload, receba o offload, chame o Açu VTS, desamarre e passe pelos molhes.
3. Use o VHF para a deriva, autorização e DP. Entregue o manifesto e receba as cargas de retorno. A campanha varia entre P-25, P-31, FPSO Forte e P-54, evitando repetir a unidade e o mesmo manifesto na viagem seguinte.
4. Confirme a chamada do apoio, regresse ao T2 e descarregue o backload.
5. Escolha F2, Alfa ou Delta. Chegue à área, reduza a velocidade, prepare o ferro e largue. O cenário de Macaé também pode ser aberto em treino independente por `?macae=1`.
6. Inicie o exercício separado em mar aberto. O jogo avalia a guinada a boreste, a passagem por bombordo e a distância dos três contatos. O exercício pode ser repetido.

A campanha tem salvamento local próprio neste navegador. A viagem clássica com diesel permanece acessível pelo mesmo menu ou por `?campanha=0`. Em uma recarga, içamentos interrompidos voltam à origem, cabos em manobra voltam à condição anterior e um teste de deriva incompleto precisa ser repetido. Os treinos não substituem o progresso salvo.

A carta é uma representação para jogo. Veja [fontes, áreas e limitações](data/ANCHORAGES.md) e [créditos da base geográfica](data/ACU-LICENSE.md). Não há conexão com VTS, AIS ou rádio real.

Para reconstruir o arquivo único, execute `node tools/build-offline.cjs`. Para validar o cenário e as regressões, execute `node tests/voyage.test.cjs`, `node tests/core.test.js`, `node tests/ui.test.cjs` e `node tests/ocean.test.cjs`.

### Alpha 0.9.8

- Use `?vista=externa` para abrir a câmera externa ou `?macae=1&vista=externa` para treinar em Imbetiba sem abrir a carta. Na horizontal, joystick à esquerda e manete à direita. O botão THRUSTERS abre os comandos de proa e popa junto ao joystick. Arraste no espaço livre para olhar ao redor.
- O treino `?bags=1` preserva a viagem. Receba rancho e manutenção pelo guindaste de boreste do Deck 01 e devolva os resíduos à lancha. A mesma operação faz parte da missão inicial no F11.
- O rastro registra a posição e o empuxo de cada hélice e perde intensidade ao longo de 48 segundos simulados. A espuma de proa acompanha o contorno do casco em marcha avante.
- Macaé tem fachadas, telhados e 220 edificações cenográficas adicionais junto às ruas. O preenchimento visual usa o recorte OpenStreetMap já incluído e não modifica a carta nem as colisões.

### Alpha 0.9.9

- Toque em **Folga** ou abra **☰ → Sonda, calado e maré**. Confira a profundidade sob o casco e o ponto de menor folga. Em **Carta → Sondar**, toque na água sem alterar sua derrota.
- Abra `?raso=1` com calado de 5,0 m ou `?raso=1&calado=4.5` com 4,5 m. Dê avante a 000° com 65% de potência em maré zero. Compare a passagem pelo banco de treino. Se encalhar, toque em **Recuperar**. Use **Retomar** para voltar à viagem.
- A batimetria parcial é uma aproximação para o simulador. Consulte [referências e limitações](data/BATHYMETRY.md). O jogo não serve para navegação.

### Alpha 0.9.10

- Em **Bordo → Tripulação**, confira os 15 tripulantes. O jogo alterna os quartos de 12 horas às 00h e às 12h. Cada turma tem um piloto, dois MNC e um MNM. Os outros sete postos ficam sem escala diária predefinida.
- A primeira missão registra a troca integral pela lancha no F11. Embarcam 15 e desembarcam 15. O registro só avança no fim da animação. Use `?troca=1` para treinar sem substituir a campanha salva.
- No computador, use W/S para a manete, Shift + W/S para 1%, A/D para guinar, Q/E para deslocamento lateral e espaço para neutro. P alterna DP, T mostra os thrusters, Z mostra os azimutais, M abre a carta, C muda a câmera e V alterna a vista livre. O botão **? Atalhos** mostra a lista. Ao recolher o painel de thrusters, os comandos transversais manuais voltam ao neutro.
- Depois da autorização pelo VHF, recolha a missão para acompanhar a distância ao ponto de trabalho, as componentes relativas à proa e o estado do DP. A confirmação exige até 9 m de distância ao ponto, alinhamento e DP estável. O DP mantém o ponto onde foi ligado. A compensação de corrente e os esforços nos dois azimutais e dois thrusters são aproximações de jogo. Abra `?dp=1` para experimentar na FORTE.
- Em `?macae=1&vista=externa`, o fundo simulado de Imbetiba cobre as duas faces de cada píer. O molhe e o cais continuam sólidos.
- Execute `node tests/dp.test.cjs` para simular os seis berços, o limite do DP, a recuperação depois de uma perturbação e as duas formas de rendição.

### Alpha 0.9.11

- O leme e o piloto de proa dependem do seguimento longitudinal na água e do empuxo dos propulsores principais. Com a manete em neutro, o efeito do leme diminui à medida que o navio perde seguimento. A deriva com a corrente, sozinha, não dá governo.
- O joystick continua indicando o bordo desejado da guinada. Para girar parado, use os thrusters de proa e popa em sentidos opostos ou os azimutais com empuxos diferentes. O DP continua comandando os propulsores de forma independente.

### Alpha 0.9.12

- O indicador mostra a ordem e o ângulo efetivo enquanto o leme se desloca. A máquina virtual percorre 4° por segundo. O casco ganha e perde velocidade de guinada de forma gradual, com uma aproximação de primeira ordem de [Nomoto](https://www.fossen.biz/publications/1993%20Fossen%20SCSS.pdf#page=3). O piloto antecipa o contraleme. Os parâmetros foram escolhidos para o jogo, sem ensaio de mar do PSV.
- Compare `?mare=enchente` e `?mare=vazante` no Açu. Os dois treinos partem a 6 nós sobre o fundo. A potência e o seguimento na água mudam. Mantenha a mesma ordem de leme por 15 segundos e compare a variação de proa. A sonda mostra a corrente e o fluxo longitudinal relativo na popa, sem incluir o jato do hélice.
- O ciclo idealizado de 12 h 25 min e 12 s inverte a corrente ao longo dos canais do Açu e de Macaé. O modelo considera a [velocidade relativa à água](https://www.fossen.biz/html/marineCraftModel.html) e a diferença de corrente entre proa e popa. Fixar o nível desativa a parcela de maré. A corrente de fundo continua fora dos canais. Na realidade a [relação entre maré e corrente](https://tidesandcurrents.noaa.gov/faq.html) depende do local. Os horários, campos de corrente e fundos são fictícios.
- Em Configurações, ajuste o vento e a direção de onde vêm as ondas. Compare `?mar=30&de=0&vista=vante` e `?mar=30&de=90`. A [escala Beaufort do Met Office](https://weather.metoffice.gov.uk/guides/coast-and-sea/beaufort-scale) orienta a altura de referência em mar aberto desenvolvido. Há atenuação nos portos, arfagem, balanço, perda de seguimento, deriva, compensação pelo DP e respingos no convés e nos vidros de vante.
- Execute `node tests/sea.test.cjs` e `node tests/ui.test.cjs` na raiz. Para atualizar a versão de arquivo único, execute `node tools/build-offline.cjs`.

### Alpha 0.9.13

A embarcação ganhou uma planta interna inspirada na descrição de bordo do Santos Supporter. As dimensões internas, a distribuição dos equipamentos, os trajetos e a posição longitudinal dos cabeços são aproximações. A planta serve ao jogo. Bombas, válvulas, painéis e motores são modelos visuais, sem simulação individual de circuitos.

- Abra `?andar=1&deck=-1&planta=1` ou escolha **Conhecer a praça de máquinas** em Configurações. **Planta** ou **P** exibe o nível, a posição e os locais de inspeção. Selecione um deles para ir direto ao compartimento. Para andar, use as setas ou WASD e arraste para olhar. Acione cada porta estanque perto da soleira pelo botão ou pela tecla **E**.
- Na praça de máquinas, siga a faixa central. De ré para vante ficam praça de leme, stern thruster, silos, bombas, MCP, MCA, centro de controle a BB, compartimento elétrico a BE e bow thruster. Há uma saída a BB junto aos geradores e uma escada interna no acesso ao casario. Os equipamentos têm bases, estrados, dalas, tubulações e anteparas. O modelo detalhado da praça só é desenhado nas vistas a pé próximas.
- A escada interna sobe para o piso das áreas comuns, Deck 01 com camarotes duplos, Deck 02 dos oficiais e Deck 03 do passadiço. Ao desembarcar de um lance, contorne pelo corredor central e volte ao início do próximo. A escada externa de boreste continua disponível.
- Em `?andar=1&local=amarracao`, veja o espalha-cabo de boreste. A face externa fica a 7,60 m do eixo e a antepara a 8,70 m no trecho reto. A faixa de 1,10 m inclui os cabeços. A face interna a 7,46 m alinha a fileira de contêineres. A migração preserva a posição anterior se o deslocamento causar sobreposição.
- Em `?porto=3&posto=1`, selecione **Amarrar** e **Passar cabo**. Três cabeços duplos do convés de carga e um do castelo por bordo substituem a sequência por baia. A câmera acompanha a praça ativa.
- Execute `node tests/ship.test.cjs` para verificar as duas saídas, escadas, portas, corredores, cargas, posições de amarração e geometria. As verificações da planta e da renderização ficam em `tests/ui.test.cjs` e `tests/ocean.test.cjs`.

### Alpha 0.9.14

- Em **Câmeras → Popa submersa**, arraste para girar, use BB ou BE para aproximar e Ambos para retornar. A roda do mouse ajusta a distância. Acesse `?popa=1` para entrar num treino independente a 25% avante. Toque em **Controles** para manobrar. Use `?popa=1&lado=be` para começar por boreste.
- O fundo sobe em duas curvas sobre os hélices, com quilha central, tubulões, eixos, anodos, lemes perfilados e defensas no espelho de popa. No modo convencional, os dois hélices giram em sentidos opostos. A ré muda o passo das pás. Os lemes acompanham o ângulo atingido. AZ e DP exibem o arranjo azimutal alternativo do jogo, sem leme separado. A seleção entre arranjos é uma convenção visual do simulador.
- Em **Configurações → Treino de DP**, escolha vento de 0 a 50 nós e corrente de 0 a 3 nós com direções de origem independentes. Os exercícios iniciam carregados com proa 000°. Use `?dpvento=40&corrente=1&de=90` para tempo pelo través de boreste. Acrescente `&deCorrente=270` para inverter apenas a corrente. A corrente fixa se aplica só a esse exercício. Na viagem continuam valendo a corrente local e a maré simulada.
- O indicador de DP mostra a maior fração de empuxo entre os quatro propulsores, não a potência da praça de máquinas. O treino indica também a unidade e o desvio horizontal em relação ao ponto de ativação do DP. Uma unidade saturada ainda pode ser compensada pelas outras. A força residual produz deriva e o desvio pode ultrapassar a tolerância de 9 m.
- Em baixa velocidade, a estimativa considera pressão do vento, área exposta pela carga, corrente relativa à proa, calado, deriva de ondas e momento de guinada. A alocação limita cada principal a 255 kN, o túnel de vante a 192 kN e o de ré a 138 kN. São hipóteses do jogo. Os comandos do DP são idealizados e não modelam a rede elétrica, o tempo de giro dos azimutais nem a interação completa dos jatos. As dimensões, rotações, forças e envelopes não foram aferidos no Santos Supporter. Não usar para decisões a bordo.
- Referências de concepção — [Kongsberg K-Sim Engine Offshore AHTS](https://www.kongsbergmaritime.com/products/simulation/k-sim-engine/k-sim-engine-offshore-krupp-mak-m42-ahts/) para a configuração convencional e [MTS DP Operations Guidance, Part 2, Appendix 2](https://dynamic-positioning.com/wp-content/uploads/2025/05/DP-OPERATIONS-GUIDANCE-PART-2-APP-2-Rev3-Apr21-VESSELS.pdf#page=22) para comparação de capacidade e desempenho ambiental.
- Rode `node tests/stern.test.cjs` para verificar folga no casco, eixos, ré, leme, avaria, empuxo e deriva em 90 s com passo de 0,1 s. A estatística descarta os 30 s iniciais. Os testes de câmera, painel, continuidade de campanha e desenho WebGL estão em `tests/ui.test.cjs` e `tests/ocean.test.cjs`.

### Alpha 0.9.15

- O primeiro toque ou comando de teclado libera o áudio. O alto-falante na barra superior alterna o mudo. Em **☰ → Som a bordo**, ajuste volume geral, motores e propulsores, mar e tempo, aves ou manobras e avisos. Use **Apito do navio** ou **B** durante a manobra. As preferências ficam salvas localmente, separadas da campanha. Ocultar o jogo suspende o som.
- Para ouvir as diferenças, abra `?andar=1&local=mcp` e passe pelo centro de controle, camarotes e convés. Os motores respondem à rotação dos eixos, à carga do DP, às avarias e à distância. A posição da câmera, o sentido do olhar e as portas estanques afetam a mistura estéreo. A câmera submersa em `?popa=1` destaca os hélices.
- Compare `?paisagem=1&clima=calmo` com `?paisagem=1&clima=temporal`. A chuva no passadiço, as rajadas, os trovões e a pancada das ondas acompanham as condições simuladas. O cálculo dos respingos também posiciona a água batendo no casco. As aves são mais presentes de dia, perto da costa e com vento fraco.
- Há efeitos para passos, portas, máquinas auxiliares, lancha, tráfego próximo, guindaste, movimentação de carga, amarração, ferro, bombas, VHF, tarefas, DP, colisão e encalhe. As chamadas usam sinais sonoros sem diálogo falado. Os avisos e os timbres são fictícios, sem finalidade operacional.
- O áudio é sintetizado localmente pela Web Audio API, inclusive no arquivo único offline. O relógio de áudio segue o tempo real. Sem suporte no navegador, o simulador continua em silêncio. Verifique com `node tests/sound.test.cjs`, `node tests/ui.test.cjs` e reconstrua com `node tools/build-offline.cjs`.

### Alpha 0.9.16

- **Popa submersa → Fundo** mostra o casco sem o corte na linha d’água, os hélices e o relevo. A **Sonda** abre a câmera no ponto de menor folga. Na área com cobertura, a malha de areia e a verificação de contato usam a mesma função de profundidade e a mesma maré. A malha interpola amostras a cada 2,25 m. Fora da cobertura, o cenário é ilustrativo e a sonda permanece sem leitura.
- Compare `?popa=1` e `?encalhe=1`. O treino de encalhe leva o navio até o banco fictício de Macaé com 5 m de calado. Toque em **Recuperar → Repor o PSV em água livre** para continuar. Nos treinos, **Retomar** devolve o jogador à viagem salva.
- **Ferro e fundeio → Largar ferro** abre uma sequência de 8,6 s a boreste. A câmera acompanha o ferro do escovém até o leito e volta à vista anterior. **Pular** e **Rever cena do fundeio** não alteram a missão. O treino direto é `?ferro=1`. A animação da amarra é visual, sem cálculo de esforços ou de poder de unhar.
- `?luzes=macae` e `?luzes=acu` começam às 21h30 simuladas. Gire a vista para observar as luzes de bordo, de mastro e de alcançado. Fundeio e encalhe têm configurações próprias. A iluminação inclui o tráfego próximo, plataformas, janelas, vias, boias e reflexos. Referência para os setores e estados do PSV — [regras 21, 23 e 30 do RIPEAM, edição USCG](https://navcen.uscg.gov/sites/default/files/pdf/navRules/Handbook/NavRules_Handbook_Corrected_08_08_2024.pdf). Posições das luminárias, alcances e ritmos dos lampejos são aproximações do jogo. Sem uso para navegação.
- Execute `node tests/marine.test.cjs`, `node tests/ocean.test.cjs` e `node tests/ui.test.cjs`. Para gerar o arquivo único, execute `node tools/build-offline.cjs`.

### Alpha 0.9.17

- `?cais=1` e `?cais=be` mostram os quatro cabos no T2 por bombordo e boreste. A colisão respeita a frente contínua das defensas, incluindo o verdugo do PSV. No trecho reto, um toque lento pode deslizar ao longo do cais. Os cabos aproximam e alinham a embarcação ao longo da operação. Viagens antigas sobrepostas são reposicionadas se houver água livre. Teste com `node tests/quay.test.cjs`.
- A mistura remove o ruído branco contínuo dos motores, suaviza os propulsores e reduz os agudos do vento, chuva, espuma e ondas. Use `?aves=1` ou **Som a bordo → Ouvir gaivotas** para testar as duas gravações. Elas tocam de forma espaçada durante o dia, principalmente perto da costa.
- Gravações de campo de Tony Phillips via Wikimedia Commons — [Larus atricilla.ogg](https://commons.wikimedia.org/wiki/File:Larus_atricilla.ogg), Massachusetts, 2002, e [Chroicocephalus philadelphia.ogg](https://commons.wikimedia.org/wiki/File:Chroicocephalus_philadelphia.ogg), Nova York, 2004. Ambas sob [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Aplicamos filtros, transições, ajuste de volume, conversão para MP3 e pequenas variações de reprodução. Os dados estão incorporados em `sound.js` para funcionar offline.

### Alpha 0.9.18

- Em **☰ → Estabilidade e avarias**, inspecione a banda, o momento transversal, a água embarcada e o último impacto. O sistema reage às cargas com posição e peso da estiva e aos contatos com estruturas ou tráfego. As cinco cargas antigas sem manifesto físico não entram no cálculo. O encalhe conserva a penalidade e a recuperação existentes.
- Em `?avaria=carga`, coloque os seis contêineres de 30 t a BB ou BE e depois toque em **Distribuir**. O treino permite mudar o arranjo instantaneamente para comparar a resposta. Em `?avaria=temporal`, o vento e as ondas chegam por boreste. Compare a carga toda a BB com a repartida entre os bordos. A mudança de estiva é uma função de treino, sem movimentação real de guindaste.
- `?avaria=colisao` inicia uma aproximação perigosa da P-25. A velocidade de impacto e a região atingida influenciam o amassamento, a abertura no casco e o alagamento. As sete portas entre os oito espaços inferiores limitam a propagação. **Conter** simula o fechamento das portas vizinhas, o reparo da abertura e o esgotamento. O amassamento permanece. Para observar o afundamento, use `?avaria=naufragio`, que simula o mesmo acidente até uma fase avançada. A perda da embarcação permite reiniciar o exercício ou sair sem alterar a viagem.
- O modelo de jogo usa aproximações da massa, posição dos pesos, superfície livre, inclinação longitudinal, braço de endireitamento, balanço e resposta ao vento e às ondas. As avarias são deformações visuais com parâmetros de alagamento por compartimento. A resistência do aço, a compartimentação estanque, o comportamento da água e a curva de estabilidade do navio real não foram verificados. As constantes e tempos servem apenas para a simulação. **Não usar para decidir estiva, manobra ou resposta a emergências.**
- Referência conceitual — [IMO, Ship Design and Stability](https://www.imo.org/en/ourwork/safety/pages/shipdesignandstability-default.aspx). Testes em `tests/stability.test.cjs` e `tests/ui.test.cjs`.

### Alpha 0.9.19

- No passadiço de [vante](https://simulador-offshore.vercel.app/?ponte=vante) ou de [ré](https://simulador-offshore.vercel.app/?ponte=re), toque num monitor ou em **Telas**. Mude o alcance do radar e da carta com **−** e **+**. Alterne **Janela** e **Console** para observar a manobra sem a bancada e voltar aos instrumentos. As duas estações usam a mesma proa e os mesmos bordos do navio.
- O radar simulado usa proa para cima. A carta usa norte para cima, pontos da derrota, fundeadouros e posição DP. A manobra mostra proa, velocidade, leme efetivo, taxa de guinada, movimento lateral e distância ao ponto mantido pelo DP. A propulsão acompanha comandos, rotações dos eixos e resposta dos túneis. Em WebGL as telas são atualizadas no modelo 3D. No modo de software use a ampliação.
- No modo **A pé**, abra **Planta** para visitar o [passadiço](https://simulador-offshore.vercel.app/?bordo=ponte), os [camarotes](https://simulador-offshore.vercel.app/?bordo=camarotes), a [vigia](https://simulador-offshore.vercel.app/?bordo=vigia), a [cozinha](https://simulador-offshore.vercel.app/?bordo=cozinha) e o [refeitório](https://simulador-offshore.vercel.app/?bordo=almoco). Aproxime-se de uma porta pelo lado da maçaneta ou pelo corredor para abrir ou fechar. As portas do casario são independentes das estanques da praça de máquinas.
- **Tripulação** informa a atividade e o local dos 15 embarcados. As turmas se rendem à meia-noite e ao meio-dia. A troca pela lancha continua integral. Para o cenário, o café começa às 06h, o almoço às 11h30, o jantar às 17h30 e a ceia às 23h30. Há dois grupos com meia hora cada, seguidos pela equipe de câmara. A escala muda os personagens de posto diretamente, com animações locais. O jogo renderiza quem está no andar observado para reduzir o custo no celular.
- No [temporal](https://simulador-offshore.vercel.app/?bordo=temporal), a equipe se abriga e suspende as rondas externas e os içamentos. É possível circular pelo convés e guarnecer a manobra de cabos no cais.
- Referências de organização dos consoles e visibilidade — [K-Sim Offshore](https://www.kongsberg.com/globalassets/kongsberg-maritime/documents/msim-brochures/k-sim-offshore_brochure_2_2026.pdf#page=6) e [K-Bridge MULTI](https://www.kongsbergmaritime.com/products/bridge-systems-and-control-centres/operator-environment/multi-functional-operator-station/). Instrumentos, escala e limites de tempo são simplificações para o jogo, sem uso operacional ou homologação. Testes em `tests/aboard.test.cjs` e `tests/ui.test.cjs`.

### Alpha 0.9.20

Em **Bordo → Portos e berços**, escolha o terminal e o bordo de atracação. Também dá para começar amarrado em **Ver junto às defensas**. O treino fica separado da viagem salva. Na etapa de atracação da viagem, o Cais Sul e as duas posições do Cais Norte da B-Port aceitam a operação de carga a partir da posição atual.

- [Catálogo](https://simulador-offshore.vercel.app/?portos=1) com 33 posições de treino. São 22 no T2, cinco no T1 e seis em Imbetiba. Cada uma usa o mesmo alinhamento para as defensas, a marca da carta, a aproximação e os quatro cabos.
- [B-Port](https://simulador-offshore.vercel.app/?porto=4) com nove gavetas de 25 × 70 m em uma fileira, quatro ocupadas e cinco livres. Duas pontes rolantes por galpão. Experimente o [slip 6](https://simulador-offshore.vercel.app/?slip=6). O cais convencional tem guindastes de esteiras com lança treliçada.
- [Navship](https://simulador-offshore.vercel.app/?atlas=1) com dois berços de reparos ao norte, oficinas e o dique flutuante ATLAS emerso no recuo. O dique tem colisão e aparece na carta. O alagamento e a elevação para docagem ainda não estão simulados.
- Outros exercícios no T2 incluem InterMoor, NOV, TechnipFMC, T-MULT, TECMA, DOME, TLA, Centro Náutico e Molhe Sul. No [F11](https://simulador-offshore.vercel.app/?lanchas=1), lanchas verdes e embarcações de transporte ficam paradas perto das margens.
- [T1](https://simulador-offshore.vercel.app/?portos=t1) tem posições de visita e treino no T-ORE e no T-OIL. [Imbetiba](https://simulador-offshore.vercel.app/?portos=macae) tem três píeres com dois lados, pátio, guindastes, tanques e tubulações. Exemplo de [aproximação por boreste](https://simulador-offshore.vercel.app/?berco=im2b&bordo=be).
- A divisão em posições, os nomes A/B, as profundidades, os equipamentos, a frota e as localizações são aproximações para o jogo. As posições disponíveis ao PSV não indicam autorização ou condições reais de atracação. Consulte as [fontes geográficas e industriais](data/ACU-LICENSE.md).
- Execute `node tests/ports.test.cjs` para verificar os trajetos, folgas, cabos, transferência na viagem e obstáculos. Gere o HTML autônomo com `node tools/build-offline.cjs`.

### Alpha 0.9.21

Em **Bordo → Treino · gato e eslinga**, escolha [entrega na P-25](https://simulador-offshore.vercel.app/?icamento=entregar) ou [recebimento na P-54](https://simulador-offshore.vercel.app/?icamento=receber&unidade=p54). O treino abre com o PSV em DP. No fim, use **Voltar à missão** para retomar a viagem salva.

- Como moço ou marinheiro de convés, toque em **Pegar argola** e **Engatar gato** na entrega. No recebimento, espere a carga assentar e use **Desengatar gato** e **Guardar eslinga**. No teclado, pressione **F** em cada etapa. A espera pausa o guindaste e mantém o ambiente em movimento.
- O pessoal do outro convés age automaticamente. Nas demais funções, o marinheiro também executa a parte de bordo. A tarefa de engate da carreira exige concluir a entrega manual.
- Na campanha e nas ordens de serviço, o manifesto muda ao concluir a operação. Cancelar ou interromper o içamento por mau tempo devolve a carga à origem. No F11, os bags usam o guindaste de boreste do Deck 1.
- Os tripulantes têm articulações, uniformes e poses por atividade. Os conveses das unidades têm pedestais, áreas de circulação e dez posições visuais por bordo. As unidades usam arranjos representativos de cada classe. A folga e a tensão são animações simplificadas, sem cálculo de esforços ou validação para operações reais.
- Para testar, execute `node tests/rigging.test.cjs` e `node tests/ui.test.cjs`. Para atualizar a cópia autônoma, execute `node tools/build-offline.cjs`.

### Alpha 0.9.22

[Embarque de 28 dias](https://simulador-offshore.vercel.app/?campanha=1) · [Píer 3B por bombordo](https://simulador-offshore.vercel.app/?berco=im3b&bordo=bb) · [Treino de abandono](https://simulador-offshore.vercel.app/?abandono=1)

- O primeiro embarque começa às 08h no F11. A data inicial usa o dia no horário de Brasília. A escala avança pelo tempo simulado. As duas turmas de serviço se revezam a cada 12 h. A troca integral substitui os 15 tripulantes, com nomes fictícios.
- Em **Bordo → Embarque · 28 dias**, consulte o diário, o manifesto e os saldos. Uma viagem antiga pode ser retomada. A opção de começar 28 dias pede confirmação antes de substituir o progresso anterior.
- A primeira volta passa por Imbetiba. As ordens seguintes alternam entregas urgentes, coleta com saída vazia, convés parcial e cheio. A escolha usa três berços do Açu, seis faces de Imbetiba e 12 unidades do mapa. Há preferência por unidades próximas de Macaé e exclusão das últimas três visitadas. O sorteio e as operações parciais permanecem salvos.
- Diesel e água em m³ e cimento em toneladas exigem conectar, transferir e desconectar no cais antes de entregar na unidade. Use o relógio para acelerar o bombeio. A retirada de lixo e a reposição de rancho voltam como tarefas de cais após 13 a 15 dias.
- Em águas abertas na ida ou no retorno, toque em **Saltar viagem** e escolha 10 ou 5 MN. A previsão considera a distância da derrota sugerida a 12 nós. A simulação avança o relógio, o calendário e a distância, sem executar manobras ou encontros no percurso omitido. O salto termina em neutro e fica indisponível durante encontros e avarias abertas.
- Na campanha, acima de 25 nós de vento perto da unidade, a operação é suspensa. O jogo pede afastamento para fora dos 500 m e chama de volta com até 23 nós. Repita o teste de deriva e a autorização. A transferência mantém o saldo anterior.
- O atendimento no ATLAS começa com atracação no cais 1 da Navship e simula as horas de reparo. Em emergência, o abandono inclui reunião, bote, duas balsas e conferência dos 15. Se houver perda antecipada, ajude quem está na água a alcançar as balsas. São regras fictícias do jogo, sem uso operacional.
- Ao completar 28 dias, finalize a ordem em curso e retorne ao F11. Após a troca, **Assumir nova turma** mantém o calendário, a posição, a carreira e o histórico. O próximo embarque começa pelo rancho.
- O painel do cais indica o bordo observado em relação à proa e distingue desalinhamento, afastamento das defensas e diferença longitudinal. No P3B do cenário, proa para fora corresponde a cerca de 031° com o cais a bombordo.

Execute `node tests/rotation.test.cjs` para verificar as transições, a continuidade do calendário, a conservação dos saldos e as derrotas. O HTML autônomo inclui as mesmas regras.

### Alpha 0.9.23

[Retomar o embarque](https://simulador-offshore.vercel.app/?campanha=1) · [Rota da proa](https://simulador-offshore.vercel.app/?bordo=fuga) · [Ponto de encontro](https://simulador-offshore.vercel.app/?bordo=encontro)

- A pintura do contêiner usa o número final de códigos como `I1`, `1-I1` e `12-B4`. A carga conserva o código inteiro no manifesto e na partida salva. Isso corrige o desaparecimento do navio e do cais durante a transferência. As cargas confirmadas permanecem a bordo ao retomar. Um içamento interrompido antes da confirmação pode ser repetido.
- Na proa, siga as setas amarelas para ré. Contorne o casario por BB ou BE, desça a escada de boreste e siga até o símbolo verde no centro do convés, junto à baia 1. A planta mostra o trajeto nos dois pisos. No exercício de abandono, a câmera acompanha a reunião dos 15 tripulantes antes do lançamento do bote.

Para verificar a renderização do manifesto e a circulação com carga, execute `node tests/manifest-render.test.cjs` e `node tests/escape.test.cjs`.


### Alpha 0.9.24

[Continuar a campanha](https://simulador-offshore.vercel.app/?campanha=1) · [Confirmar DP](https://simulador-offshore.vercel.app/?dp=1) · [P-08 à noite](https://simulador-offshore.vercel.app/?icamento=receber&unidade=p08&noite=1)

- O painel recolhido mostra a próxima ação disponível. Após confirmar o DP, entregue ou receba a carga. Ao passar os quatro cabos no cais, prossiga com a operação sem abrir a missão. Se o navio perder a posição, o indicador de DP volta a aparecer.
- Os comandos dos thrusters ficam entre o leme e a manete. Manter o dedo no console deixa de selecionar o texto. Os campos de edição continuam aceitando seleção.
- As unidades offshore têm iluminação noturna nas áreas de trabalho, nas galerias e nas janelas. Dois marinheiros trabalham no engate e desengate. Um maneja a argola e o outro cuida da trava do gato.
- Nas defensas, o jogo calcula a velocidade de aproximação no ponto de contato, incluindo a guinada. O toque lateral suave permite deslizar ao longo do cais. Uma pancada forte de proa ou popa ainda pode causar avaria.

#### Docagem no ATLAS

- A empresa programa uma primeira visita entre os dias 10 e 18 do primeiro embarque. A chamada aparece ao concluir uma ordem no cais. Também é possível antecipar essa apresentação no painel de avarias.
- Depois, a empresa ou o contratante pode solicitar nova manutenção em um intervalo sorteado de 365 a 1.460 dias simulados. A data acompanha o navio durante as trocas de turma e ao retomar o jogo. A manutenção dura 8 ou 12 horas de jogo, podendo levar mais tempo se houver avarias.
- O botão **Pedir reparo de avaria** independe da data. Solicite em trânsito ou no encerramento da ordem no cais, após conter o alagamento e esgotar os porões. O reparo avulso preserva a programação.
- Atraque no cais 1 da Navship e selecione **Iniciar docagem**. A entrada de ré, a elevação, o serviço e o retorno ao cais são assistidos. **Pular cena** contabiliza apenas o tempo restante. Desamarre para retomar a operação.

Treinos independentes de [reparo de avaria](https://simulador-offshore.vercel.app/?atlas=avaria), [manutenção pela empresa](https://simulador-offshore.vercel.app/?atlas=empresa) e [manutenção pelo contratante](https://simulador-offshore.vercel.app/?atlas=contratante). Os prazos e limites são parâmetros fictícios do simulador.

Execute `node tests/atlas.test.cjs`, `node tests/fenders.test.cjs`, `node tests/rigging.test.cjs` e `node tests/ui.test.cjs` para conferir essas alterações.


### Alpha 0.9.25

- A posição, a velocidade, a proa e o bordo são conferidos antes de passar os cabos. A distância para exibir o botão foi revisada na Alpha 0.9.26.
- **VHF de deriva** libera a 2 MN da plataforma. Faça o teste, transmita a deriva e confirme a autorização antes de entrar nos 500 m. A chamada ao VTS do porto continua separada.
- Na campanha de 28 dias, toque em **Aceitar retorno** e depois em **Saltar viagem**. Escolha **10 MN** ou **5 MN** do berço de destino no Açu ou em Imbetiba. A previsão usa o trecho percorrido na derrota sugerida a 12 nós. O jogo conserva os próximos pontos da carta, a carga e o bordo, com manete em neutro e tempo em ×1. Os contatos no trecho pulado não são simulados.
- O limite de navegação baixa automaticamente durante a aproximação. Os valores atuais estão na Alpha 0.9.26. Ao sair da área, selecione novamente a aceleração desejada. A manete e o piloto continuam sob comando do jogador. Em mar aberto também há a opção ×1200.
- A manobra é em tempo real. O relógio de serviço pode ser acelerado separadamente quando o navio está amarrado, fundeado ou em DP com o mangote conectado.

Execute `node tests/navigation.test.cjs` para verificar distâncias, reduções durante um quadro acelerado e saltos de retorno pelos dois bordos. Estas são regras do jogo.


### Alpha 0.9.26

[Continuar a campanha](https://simulador-offshore.vercel.app/?campanha=1) · [Treino de descarga no Açu](https://simulador-offshore.vercel.app/?descarga=10)

- **Amarrar** aparece somente nos últimos 50 m do ponto designado, inclusive com a missão expandida. A amarração ainda exige alinhamento, velocidade baixa e o bordo solicitado.
- O relógio de navegação limita a aceleração a ×20 a 3 MN, ×5 a 2 MN e ×3 a 1 MN ou nos canais de acesso. O limite cai para ×1 nos últimos 1.000 m da plataforma ou 200 m do berço ou da área de fundeio. Para voltar a acelerar, use o seletor de tempo. O VHF de deriva continua disponível a 2 MN.
- Os pátios têm placas de concreto com juntas, áreas de areia, faixas de circulação e vagas de carga. No Cais Norte, uma via de serviço separa a faixa de operação do pátio de areia compactada.
- A posição das esteiras é a referência para o giro e para o corredor central. O guindaste gira com a carga elevada e a baixa na vaga marcada. Os dois lados de cada píer de Imbetiba compartilham o mesmo guindaste e pátio.
- O treino de dez lingadas começa no Cais Norte 1, amarrado por bombordo. Toque em **Descarregar volume** a cada lingada. A vista externa mostra os volumes em terra. **Retomar viagem** devolve o jogador à campanha salva.

Os testes de distância e de trajetória estão em `tests/navigation.test.cjs` e `tests/rigging.test.cjs`. Os limites e as dimensões das áreas de trabalho são parâmetros do jogo.

### Alpha 0.9.27

- [Teste de deriva](https://simulador-offshore.vercel.app/?aproximacao=1&dist=1852). A chamada de chegada e início do teste fica disponível a 2 MN. Fora dos 500 m, deixe o navio perder seguimento com os comandos em neutro. Transmita o resultado após 60 s simulados. Confira os sete itens recebidos pelo VHF. Uma pendência mantém a entrada bloqueada. Uma nova deriva substitui o relatório e a ordem anterior.
- Na chegada ao Açu ou a Imbetiba na campanha, chame pelo VHF a até 6 MN do berço. Confirme os seis grupos de informações. A autorização vale para aquela escala. O comando **Amarrar** continua restrito aos últimos 50 m e a conferência de alinhamento segue independente.
- [Radar com três contatos](https://simulador-offshore.vercel.app/?ponte=ais). Abra **Telas → AIS** no passadiço para ver as marcações, distâncias, proas, rumos e velocidades do tráfego simulado até 12 MN. O radar prioriza o contato em risco mais imediato dentro da escala selecionada. CPA e TCPA são projeções lineares. O exercício de roda a roda começa isolado do progresso salvo.
- [Fundeio no F11](https://simulador-offshore.vercel.app/?ferro=1). O ferro mantém sua posição no fundo. O navio gira com o esforço combinado da corrente e do vento, dentro do alcance simulado da amarra. A carta na escala de manobra mostra o ferro. Em deriva livre, o vento lateral sobre o casario e a diferença de corrente entre proa e popa podem mudar a proa mesmo sem propulsão.
- [Carta de derrota](https://simulador-offshore.vercel.app/?rota=1). Alterne a escala até **Oceânica · ANP**. Toque em **Sondar** para consultar estimativas em metros sem alterar a derrota. Veja as fontes em [Batimetria](data/BATHYMETRY.md).

Os checklists são adaptações de jogo. Os alcances, o tempo de teste, as liberações e os alertas não têm validade operacional. O conteúdo combina o [GOMO, apêndice 8-A](https://www.g-omo.info/gomo), o [procedimento do VTS do Açu, seção 5.5](https://portodoacu.com.br/wp-content/uploads/2025/08/PO.PA_.COR_.005-Procedimento-para-os-Usuarios-na-Area-VTS-do-Porto-do-Acu.pdf) e as [informações públicas da Petrobras sobre Macaé](https://petrobras.com.br/quem-somos/porto-de-macae). O canal 14 corresponde à comunicação com o píer de Imbetiba. As perguntas não reproduzem formulários de contratantes. Os campos do [AIS classe A](https://navcen.uscg.gov/ais-class-a-reports) são simulados e os identificadores são fictícios.

Rode `node tests/bridge-watch.test.cjs` para conferir a inversão da corrente, a deriva, a entrada por VHF, os contatos AIS e a cobertura da grade oceânica.

### Alpha 0.9.28

- [Treino de mangote com comandos manuais](https://simulador-offshore.vercel.app/?mangote=1&manual=1) ou [com a equipe automática](https://simulador-offshore.vercel.app/?mangote=1). Os treinos começam com 120 t de cimento já recebidas no Açu. A campanha mantém o recebimento no cais e o saldo da viagem.
- Em **Confirmar DP**, o primeiro içamento envia o bag de RADius, RadaScan e prisma à unidade. A entrega libera o manifesto. Cancelar ou perder a posição antes de concluir mantém a etapa pendente.
- Use **Receber mangote**. A dupla recebe a ponta do guindaste, amarra o mangote e conecta a flange no manifold. Só depois é possível iniciar a bomba. Ao completar o volume, escolha **Devolver mangote**. As ações de convés ficam a cargo do jogador nas funções de moço e marinheiro. O equipamento e a sequência são ilustrativos para o jogo.
- Depois de recolher o último cabo e ao aceitar o retorno da plataforma, o DP mantém a posição enquanto estiver operacional. Use **Sair DP** para assumir os comandos. A saída devolve o relógio a ×1.
- Na espera em DP, o relógio de serviço pode avançar até ×1.800, inclusive perto de instalações. O movimento do PSV continua em tempo real. Durante içamentos, manobras de cabos e emergências há restrições. Para esperar uma frente passar, escolha **Variável**. Os modos de tempo fixo mantêm o cenário selecionado.
- Ao chegar ao Açu ou a Imbetiba, a carta acompanha a região local. Com berço de destino, entra na aproximação a 2 MN e na escala de manobra a 350 m. A seleção manual de escala dentro do porto vale até sair da área.

Execute `node tests/handover.test.cjs` para verificar a passagem do comando em DP, o relógio, o bag e as conexões de água, diesel e cimento.

### Alpha 0.9.29

[Ouvir o rádio VHF no treino](https://simulador-offshore.vercel.app/?vhf=1). Em **Bordo → Som a bordo**, toque em **Porto** ou **Plataforma** para ouvir uma chamada e a resposta. A primeira interação ativa o áudio no navegador. O controle **Vozes do VHF** pode ficar em zero sem silenciar os demais avisos.

O jogo inclui 35 falas sintéticas originais, em português brasileiro, com filtro de rádio. As falas acompanham a chegada, teste de deriva, checklist, liberação de entrada, movimentação do bag e do mangote, afastamento por vento e retorno. A ordem de entrada da unidade usa o bordo e o guindaste escolhidos pela simulação. Dados específicos da viagem como velocidade de deriva e identificação do berço continuam na tela. As mensagens são fictícias e não têm validade operacional.

A versão offline inclui os áudios. A geração foi feita localmente com Piper 1.9.2. As fichas abaixo indicam CC0 para as bases de gravação. O jogo distribui apenas as falas prontas, sem o sintetizador ou os pesos das vozes.

- [Cadu](https://huggingface.co/rhasspy/piper-voices/blob/main/pt/pt_BR/cadu/medium/MODEL_CARD) interpreta o passadiço do PSV.
- [Jeff](https://huggingface.co/rhasspy/piper-voices/blob/main/pt/pt_BR/jeff/medium/MODEL_CARD) interpreta o porto.
- [Faber](https://huggingface.co/rhasspy/piper-voices/blob/main/pt/pt_BR/faber/medium/MODEL_CARD) interpreta a plataforma.

Para gerar as falas novamente, instale FFmpeg e piper-tts 1.9.2, coloque os arquivos .onnx e .onnx.json das três vozes medium em uma pasta e execute `python tools/build-vhf.py PASTA`. Em seguida, execute `node tools/build-offline.cjs` e `node tests/vhf.test.cjs`.

### Alpha 0.9.30

Treine a saída no [Açu por bombordo](https://simulador-offshore.vercel.app/?barreira=1) ou em [Imbetiba por boreste](https://simulador-offshore.vercel.app/?barreira=macae&cais=be). Pelo menu, abra **Bordo → Portos e berços**, escolha o cais e toque em **Treino de saída · barreira e VHF**. O treino começa com os quatro cabos passados e preserva a campanha. Toque na cena para ativar o som no navegador.

- O bote do porto passa a barreira pelo lado da água. A carga e as transferências aguardam o fechamento. A barreira permanece até terminar o serviço no cais.
- Ao receber o aviso do porto, toque em **Chamar bote**. Aguarde o recolhimento e a confirmação de bote safo. Use **Ligar motores** para chamar a praça de máquinas e aguarde a partida dos dois motores.
- Use **Chamar porto** para consultar o tráfego e pedir saída. Em caso de conflito, aguarde amarrado e consulte de novo. A autorização libera **Desamarrar**. O DP assume ao largar o último cabo, se disponível.
- O tráfego simulado é conferido na autorização e antes do primeiro cabo. O jogo considera contatos a menos de 180 m ou com aproximação prevista a menos de 220 m nos próximos três minutos, dentro de 1.600 m. Os valores e tempos de animação são parâmetros fictícios.
- São 48 falas em português brasileiro. As 13 novas incluem respostas do bote e da praça de máquinas com a mesma voz sintética do porto. A campanha salva a fase da barreira. Partidas antigas já amarradas retomam com a barreira instalada.

### Alpha 0.9.31 — Bote de trabalho e passadiço

- [Acompanhar o bote no Açu](https://simulador-offshore.vercel.app/?barreira=1) ou [ver em Imbetiba por boreste](https://simulador-offshore.vercel.app/?barreira=macae&cais=be). O lançamento e o recolhimento duram 48 segundos cada. Use **Vista geral** para conferir o contorno do PSV e **Ver bote** para acompanhar o trabalho de perto.
- O semirrígido de aproximadamente 7 m tem motor de popa, console, dois tripulantes e rolete lateral. O casco acompanha a superfície em quatro pontos. A barreira flutua com o mar e permanece ao redor do PSV até o chamado para retirada. As partidas da versão anterior mantêm a porcentagem concluída.
- [Visitar vante](https://simulador-offshore.vercel.app/?passadico=vante), [visitar ré](https://simulador-offshore.vercel.app/?passadico=re), [ver a proa](https://simulador-offshore.vercel.app/?passadico=proa) ou [usar os monitores](https://simulador-offshore.vercel.app/?passadico=console). Também se chega às duas estações pelo menu de câmeras. As referências do Santos Supporter orientaram a disposição dos bancos e comandos, as janelas inclinadas para fora no alto, as passarelas e o acabamento. As dimensões são estimadas para o jogo.

### Alpha 0.9.32 — Aproximação e escala

- [A dez milhas da P-25](https://simulador-offshore.vercel.app/?aproximacao=1&dist=18520), use **VHF 1h**. O PSV pode informar uma hora fora entre 6 e 13 MN. De 2 MN até o limite dos 500 m, informe a chegada e faça o teste em neutro por 60 segundos simulados.
- Informe o resultado. O jogo mede o deslocamento com vento e corrente e procura uma posição da qual o PSV derive para longe da unidade. Compara proas nos dois sentidos da deriva e pequenos ajustes de ângulo. O centro da unidade e o guindaste designado devem ficar do mesmo bordo, com alcance para o convés. Confira a proa, o bordo e o guindaste no VHF.
- Envie o checklist pelo e-mail simulado e fique fora dos 500 m. A conferência leva 24 segundos do jogo. Na campanha, outra embarcação pode ocupar o lado escolhido por mais 15, 30 ou 60 minutos. A unidade reavalia as condições antes da autorização. O jogo usa 57 falas gravadas.
- Em DP, entregue o bag de referências. A unidade instala os equipamentos na lateral. Recolha o bag pelo guindaste antes de encerrar a escala. O DP segue ligado até a saída manual.
- A programação de atracação considera berço ocupado, horário de entrada e disponibilidade da carga. A espera normalmente ocorre antes de entrar. Num caso raro de offload atrasado, o PSV sai após o backload e volta ao mesmo cais em 24 ou 48 horas simuladas.
- Teste a barra fechada em [Macaé](https://simulador-offshore.vercel.app/?barra=macae) e [Açu](https://simulador-offshore.vercel.app/?barra=acu). O jogo usa vento médio a partir de 40 nós ou onda em mar aberto a partir de 6 m. Aguarde no fundeio indicado, avance o relógio e peça autorização pelo VHF após a chamada. A redução por proximidade permite selecionar outra velocidade na mesma faixa. Há limites separados durante manobras, contato e emergência.
- Veja o [casario](https://simulador-offshore.vercel.app/?passadico=casario), caminhe pela [asa](https://simulador-offshore.vercel.app/?passadico=asa) ou assuma o [posto de ré](https://simulador-offshore.vercel.app/?passadico=piloto-re). Use **Levantar** e **Sentar**. O jogador ocupa a vaga do piloto de serviço. O imediato faz o quarto da meia-noite ao meio-dia e o comandante assume até a meia-noite.
- Na [saída de Macaé](https://simulador-offshore.vercel.app/?litoral=macae), compare o traçado da carta com a costa em 3D. Veja os limites do modelo em [Batimetria](data/BATHYMETRY.md).
- Para testar a seleção de bordo nas 12 unidades, a espera e a autorização, execute `node tests/offshore-watch.test.cjs`. Procedimentos, tempos e limites são regras fictícias do simulador. Não use o jogo para navegação nem para planejar operações reais.

### Alpha 0.9.33 — Convés, tanques e central de controle de máquinas

- [Carregar no Açu](https://simulador-offshore.vercel.app/?carga=1) ou [começar pela última das 28 lingadas](https://simulador-offshore.vercel.app/?carga=28). Quando o guindaste anunciar a carga, toque em **Mudar baia** no início da animação. O jogo pausa para a escolha. O convés confirma a posição e o passadiço acusa o recebimento.
- [Receber backload na plataforma](https://simulador-offshore.vercel.app/?icamento=receber). O guindaste da plataforma anuncia o item que entra no PSV. Na entrega à plataforma o passadiço não repete a identificação da carga.
- Nas ordens com mangote, escolha a linha antes de bombear. Acompanhe os níveis, o efeito da superfície livre, a banda e os calados em **CCM · Tanques e lastro**.
- [Corrigir banda no CCM](https://simulador-offshore.vercel.app/?ccm=lastro). No exercício com carga a bombordo, solicite a transferência ao CCM, alinhe as válvulas pelo MNM, aguarde a confirmação e ligue a bomba. Compare as leituras antes e depois. [Visite as válvulas](https://simulador-offshore.vercel.app/?ccm=valvulas) e [o estrado superior](https://simulador-offshore.vercel.app/?bordo=estrado).
- Veja o [plano de carga e estabilidade do PSV simulado](data/PSV-ESTABILIDADE.md) para conferir as hipóteses e limitações. Execute `node tests/ccm.test.cjs` para testar as operações.

### Alpha 0.9.34 — Caminhada, equipe de convés e abandono

- Entre na [praça de máquinas](https://simulador-offshore.vercel.app/?bordo=mcp) ou na [escada interna](https://simulador-offshore.vercel.app/?bordo=interna). Arraste o controle circular para andar, inclusive em diagonal. Com o outro dedo, arraste a cena para olhar. No computador, use WASD ou as setas e arraste a cena com o mouse. O movimento acelera e desacelera gradualmente. A assistência de passagem atua perto das escadas e portas estanques abertas. Portas fechadas, equipamentos e cargas mantêm colisão.
- [Receba carga no Açu](https://simulador-offshore.vercel.app/?carga=1). A equipe do passadiço começa olhando para ré. Use **MNC** para assumir a visão do marinheiro da argola, **Gato** para acompanhar o içamento e **Ré** para observar o convés pelo passadiço. O botão indica para onde trocar. A escolha se mantém entre as lingadas da operação, inclusive nas confirmações manuais. A visão MNC acompanha as lingadas de carga pelo guindaste do cais ou da plataforma.
- No [treino de engate](https://simulador-offshore.vercel.app/?icamento=receber), acompanhe os dois marinheiros do turno e a dupla da plataforma. Quando uma mudança de baia exigir mais tempo, o guindaste aguarda a chegada dos marinheiros. O deslocamento entre baias usa o corredor central e aproximações laterais simplificadas.
- Veja a [tripulação no refeitório](https://simulador-offshore.vercel.app/?bordo=almoco) e o [exercício de abandono](https://simulador-offshore.vercel.app/?abandono=1). Os tripulantes têm proporções e aparência próprias. Na água, cada um mantém seu percurso até ocupar um lugar na balsa.
- Para verificar a continuidade dos trajetos e a conservação das 15 identidades, rode `node tests/continuity.test.cjs`. O teste de interface verifica as trocas de posto, a permanência da câmera e a subida ao estrado.

### Alpha 0.9.35 — Tripulação e segurança no engate

- [Treino de engate](https://simulador-offshore.vercel.app/?icamento=enviar) e [recebimento de backload](https://simulador-offshore.vercel.app/?icamento=receber) com gato curvo, trava articulada e passagem da argola pela garganta. A câmera do gato aproxima a imagem durante a operação.
- A dupla se afasta antes da tensão e aguarda a carga assentar e a eslinga folgar. A área isolada leva em conta a trajetória no cais. O acesso a pé ao restante do convés continua livre.
- Rostos, macacões, ritmos de marcha, gestos e pausas individuais. Veja a [praça de máquinas](https://simulador-offshore.vercel.app/?bordo=mcp) e as [notas da modelagem](data/CREW.md).
- Rode `node tests/rigging.test.cjs`, `node tests/continuity.test.cjs` e `node tests/ui.test.cjs` para verificar o percurso, a passagem da argola, as câmeras e a pontuação.

### Alpha 0.9.36 — Informes do convés na atracação

- Abra `?slip=2` para entrar de ré ou `?slip=8&dentro=1` para começar dentro da gaveta. Um marinheiro fica em cada alheta. “Lat.” indica a folga até a defensa daquele bordo e “Fim” indica quanto falta da quina da popa à parede de fundo. Antes de entrar, “Fora” indica que a lateral ainda não alcançou a face da gaveta.
- Em **B-Port · Cais Sul**, escolha **Treino entre dois PSVs** ou abra `?berco=bport&vizinhos=1`. Saia do DP para manobrar. Um marinheiro informa da proa e outro da popa. “Navio” só aparece quando há uma embarcação no prolongamento do casco, até 150 m. Acrescente `&bordo=be` para inverter o bordo.
- Os números são estimativas. Uma distância de 3,12 m aparece como “~3 m”. Perto do contato, a dupla usa “meio metro” ou “quase encostando”. O cálculo de colisões continua independente. O simulado usa uma voz local pt-BR, quando disponível, com o volume de vozes do rádio. O painel funciona também sem áudio.
- Na passagem da barra, a dupla assume a proa. Durante a amarração os informes cessam e começa o trabalho com os cabos. Ao concluir a sequência de lingadas, a dupla volta pelo corredor central. As distâncias e rotinas são parâmetros de jogo.
- Para conferir as medições, os deslocamentos e as chamadas, rode `node tests/approach.test.cjs`.
