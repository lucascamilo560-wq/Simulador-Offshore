# Plano de carga e estabilidade do PSV simulado

Alpha 0.9.33 · unidades em metros, toneladas e metros cúbicos

O casco do jogo mede 84,73 m de comprimento e 18,29 m de boca. O calado de projeto do modelo é 5,87 m. O calado no início de cada cenário pode variar. A distribuição abaixo foi criada para o simulador e não corresponde a uma planta aprovada do Santos Supporter.

## Convés

Entre as baias 1 e 10 há quatro fileiras de posições para contêineres compatíveis. De bombordo para boreste ficam a fileira externa de BB, a interna de BB, a passagem central numerada de 3,28 m, a interna de BE e a externa de BE. A fileira externa encosta no espalha-cabo. A faixa de aproximadamente 1,10 m entre o espalha-cabo e a borda fica fora da área de estiva.

O exercício completo comporta sete unidades por fileira, ou 28 posições. A numeração indica a região longitudinal. Uma peça pode ocupar mais de uma baia. A quantidade de posições é geométrica. Ela não atesta que qualquer combinação de 28 cargas seja segura. O jogo não verifica a resistência local do piso, as forças nas peações ou os esforços de viga-navio.

No recebimento, o guindaste do cais ou da plataforma identifica a lingada, o convés combina a posição e o passadiço confirma. A escolha pode alterar reservas de peças compatíveis. A massa da peça é contabilizada ao concluir a lingada. Não há cálculo dinâmico da transferência parcial de peso durante o contato com o piso. Missões clássicas mantêm posições próprias.

## Arranjo dos tanques

O centro de cada par fica no plano diametral. O eixo x cresce para boreste e z cresce para a proa. A origem longitudinal do cenário fica cerca de 8 m a vante da referência de trim. Cada linha da tabela representa uma unidade por bordo.

| Serviço | Capacidade por bordo | x BB / BE | z | Massa específica (t/m³) | Massa do par cheio |
|---|---:|---:|---:|---:|---:|
| Água doce de carga | 150 m³ | −2,80 / +2,80 | +10,75 | 1,000 | 300 t |
| Diesel de carga | 300 m³ | −2,80 / +2,80 | −10,00 | 0,850 | 510 t |
| Cimento em silos | 60 t | −3,84 / +3,84 | −26,70 | granel seco | 120 t |
| Lastro de vante | 120 m³ | −6,20 / +6,20 | +9,00 | 1,025 | 246 t |
| Lastro de ré | 120 m³ | −6,20 / +6,20 | −25,00 | 1,025 | 246 t |

O inventário de carga a granel acompanha um produto por ordem de serviço. O estoque é separado por bordo. A linha selecionada dá prioridade a BB, BE ou ambos até encontrar o limite de capacidade ou de disponibilidade. O diesel de carga é independente do consumo dos motores. Os silos de cimento são representados por massa. Durante o bombeamento os níveis alteram o cálculo a cada passo.

## Central de controle de máquinas

A praça de máquinas tem dois níveis de trabalho ligados por uma escada a boreste. O painel também pode ser acessado durante a operação pelo menu de bordo. No exercício, um jogador acompanha as funções de cada setor.

1. O imediato solicita ao CCM o volume, a direção e o par de tanques.
2. O marinheiro de máquinas alinha as válvulas. A confirmação demora oito segundos de simulação.
3. No CCM, o jogador aciona a bomba. O jogo usa a disponibilidade de pelo menos um motor como aproximação da alimentação da bomba.
4. A transferência lateral ocorre a 180 m³/h. Pode ser interrompida e termina automaticamente quando atinge o pedido ou o limite físico. A partida salva conserva os níveis e retorna com a bomba parada.

Cada tanque começa com 60 m³. Mover 20 m³ de BB para BE no par de vante muda os níveis desse par de 60/60 para 40/80 m³. O volume total continua em 240 m³. A transferência altera o momento transversal em 254,2 t·m para BE. Não há captação do mar, descarte ou transferência entre vante e ré nesta versão.

## Como conferir os cálculos

- O deslocamento inicial de referência de 4.150 t já inclui 246 t de lastro. Somam-se os pesos da carga de convés, do estoque a granel e da água de alagamento. Transferir lastro internamente não acrescenta massa.
- Cada carga de massa m contribui com m × x para o momento transversal e m × (z + 8) para o longitudinal. O calado médio aumenta 1 m a cada 1.110 t adicionais. O trim usa um coeficiente constante e braços de 42 m para estimar os calados de vante e ré.
- A altura inicial do centro de gravidade (KG) é 5 m. O modelo atualiza KG com os momentos verticais. A altura do metacentro (KM) fica fixa em 6,30 m. A altura metacêntrica transversal corrigida é GM = KM − KG − correção de superfície livre.
- Para cada tanque líquido parcialmente cheio, o momento de superfície livre é ρ × comprimento × largura³ / 12. Divide-se a soma pelo deslocamento. As seções retangulares equivalentes medem 27 × 3,8 m para diesel, 13,5 × 3,8 m para água e 20 × 2,5 m para lastro. Tanques vazios, cheios e silos não entram nessa soma.
- Exemplo de verificação com carga simétrica de diesel de 600 m³ e sem avarias. A massa aumenta 510 t e o calado médio aumenta aproximadamente 0,46 m. O mesmo peso em posições longitudinais diferentes pode resultar em calados de proa e popa diferentes.

Os parâmetros estão em `core.js`, especialmente em `tankPlan`, `loadReport`, `pumpParcel` e `tickBallast`. São aproximações de jogo. Faltam curvas hidrostáticas específicas do casco, curvas de braços de endireitamento (GZ) e validação das condições de carregamento. Não utilize os resultados para decisões operacionais reais.

## Referências e escolhas de projeto

- [Ficha técnica do PSV Ulstein PX121H](https://horizonoffshoreservices.com/wp-content/uploads/2025/02/2019-DP2-PSV.pdf), p. 2. O comprimento de 83,318 m, a boca de 18 m e o convés de trabalho de 858 m² servem de referência de porte. As posições, capacidades e vazões do jogo são escolhas de simulação.
- [Acervo da Marinha do Brasil, estudo sobre superfície livre](https://redebim.marinha.mil.br/vinculos/000004/00000474.pdf), capítulo 3. Base para a correção pela soma dos momentos de superfície livre.
- [IMO, Resolução A.863(20), OSV Code](https://wwwcdn.imo.org/localresources/en/KnowledgeCentre/IndexofIMOResolutions/AssemblyDocuments/A.863(20).pdf), seções 1.3 e 4.3.2. Referência para a comunicação na operação offshore. As falas e a distribuição de tarefas seguem a rotina descrita pelo tripulante que orientou o projeto.
- [Diretoria de Portos e Costas, NORMAM-101](https://www.marinha.mil.br/dpc/normam-101). Referência geral para atribuições da tripulação. As etapas, permissões e tempos do exercício são simplificações do jogo.
