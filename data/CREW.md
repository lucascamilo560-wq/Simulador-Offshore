# Tripulação e lingadas

Os personagens são fictícios. Os 15 perfis combinam proporções corporais, marcha, gestos, aparência e tarefas de bordo. A malha facial usa a base HM08 do [MakeHuman](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data) e quatro formas adultas. Os arquivos de origem declaram a dedicação ao domínio público [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) em setembro de 2020. Créditos a Manuel Bastioni, Data Collection AB, Joel Palmius e Jonas Hauquier.

Para gerar novamente as tabelas, use Python 3 com NumPy. Coloque estes cinco arquivos na mesma pasta de origem e execute `python3 tools/build-heads.py CAMINHO_DA_PASTA` na raiz do projeto.

- `makehuman/data/3dobjs/base.obj` (blob Git `d26635e9326e3cca30778fd7b9c00062b03cce09`)
- `makehuman/data/targets/macrodetails/caucasian-male-young.target`
- `makehuman/data/targets/macrodetails/african-male-young.target`
- `makehuman/data/targets/macrodetails/asian-male-young.target`
- `makehuman/data/targets/macrodetails/caucasian-male-old.target`

A malha é recortada no pescoço e quantizada em décimos de milímetro. O navegador interpola as formas e calcula as normais e cores por pessoa. O modelo embarcado funciona sem buscar arquivos em tempo de execução.

## Segurança representada no simulador

A [NR-37, item 37.20.4.11](https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/inspecao-do-trabalho/seguranca-e-saude-no-trabalho/ctpp-nrs/nr-37-atualizada-2023.pdf#page=46) e o [alerta de posicionamento da IMCA](https://www.imca-int.com/resources/safety/safety-flashes/2125-stay-in-the-right-place-the-importance-of-personal-positioning/) orientaram a representação do isolamento da área e do afastamento da equipe.

Em cada lingada de convés o jogo calcula 101 posições da carga, incluindo a rotação junto ao guindaste. Reserva uma margem de 1,15 m mais uma compensação pela distância entre amostras. O guindaste da embarcação tem uma zona própria para os bags. O acesso ao restante do convés continua livre. Uma tentativa de entrar na área isolada custa até 10 XP, uma vez por lingada e limitada ao saldo. O jogador que já se encontrava ali pode sair sem desconto.

O formato do gato, o movimento da trava, os tempos, as distâncias e os pontos são parâmetros de simulação. A animação é cinemática. Ela não calcula a resistência do aço, o contato das mãos por força nem a dinâmica completa de uma carga pendular. Para operações reais, siga os procedimentos, a análise de risco e o plano de movimentação aplicáveis à instalação.
