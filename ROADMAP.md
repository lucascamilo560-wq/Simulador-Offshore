# Roadmap — Simulador Offshore e possíveis integrações com BordoAi

## Princípio
Uma viagem contínua e uma carreira marítima, com atividades interdependentes de convés, máquinas e passadiço. Experiência virtual não tem equivalência com certificados, provas ou tempo de embarque oficial. O jogo é original, inspirado na realidade operacional fotografada pelo Lucas.

## Próxima entrega prioritária
1. Controles independentes de cada azimutal: empuxo e azimute, vetores, potência e resposta ao vento/corrente.
2. Navio PSV detalhado: sala de máquinas, passadiço, casario, corredores, banheiros, convés, paiol, manifold, turco/ferro, guincho e equipamentos. Avatar caminhável, colisão, interações em primeira pessoa.
3. Serviço por função: bater ferrugem, pintar, limpar, inspeções, manutenção de filtros, geradores / propulsores, documentação e comunicações. Ferramentas visuais, execução e consequências, supervisão virtual.
4. Carreira por departamento: ordens de serviço, competências, avaliação da execução, XP e ascensão virtual separada por função; tempo virtual não pode ser convertido em tempo profissional.
5. Física progressiva: massa e inércia, distribuição de carga, calado, vento/corrente, estabilidade, aproximações, intertravamentos definidos para jogo, alarmes e falha de redundância.
6. Modelar porções reconhecíveis de Santos, Rio de Janeiro, Niterói, Macaé e Açu; mapas fictícios de treinamento, não cartas de navegação.
7. Missões adicionais: petroleiro, OSRV, AHTS/RSV, transferência entre embarcações, fundeio, reboque, SAR, troca de tripulação, manutenção e emergências.
8. Módulo de comunicação VHF fictícia com personagens; multiplayer opcional em futuro, mundo e carreira solo sempre offline.
9. Otimizar GPU e fallback CPU, áudio, iluminação, mar, sombras e modelos; produzir APK Android após validação.
10. Progressão e economia: créditos virtuais, desbloqueios cosméticos e navios, expansões opcionais pagas; preservar uma campanha gratuita completa. Nenhum pagamento real até implementar e validar direitos de acesso, recuperação de compras e transparência de preço.

## Ideias identificadas no catálogo público de referência
O catálogo MK Naval Maritime apresenta simuladores especializados por categoria, manobras azimutais, praça de máquinas, radar/AIS, carta eletrônica, GMDSS, exercícios DP, currículo e comunicação multiplayer. Referência: https://mktugboatsim.com/simuladores.html?lang=pt. Usar apenas ideias funcionais gerais; não copiar código, modelos, textos, interface ou exercícios exclusivos.

## Aplicação ao BordoAi (proposta, sem alterações no app existente)
- Rotas: opção de demonstração offline de AIS/radar e cartas com dados simulados; deixar claramente separado da navegação real.
- Vida a bordo: trilhas de estudo e checklist de familiarização por função, editáveis; não misturar progresso do jogo com registros verificados.
- Certificados: mapear cursos e competências para trilhas de estudo, mantendo alertas existentes e as regras reais de ascensão independentes.
- Conexão Marítima: comunidade de desafios, exercícios cooperativos e resultados exclusivamente virtuais, sem prejudicar as vagas.
- Oferecer o simulador como produto independente com vínculo opcional de conta. Avaliar conversão sem aumentar complexidade do BordoAi.


## Próxima etapa de navegação em águas rasas

- Referenciar as sondagens e curvas batimétricas das cartas aplicáveis a Açu e Macaé, conferindo edição, escala, nível de redução, canais, aproximações pelo sul, bancos e proximidade da costa. Marcar áreas sem cobertura.
- Permitir testar calados de 4,5 m e 5,0 m. Calcular a menor folga sob a quilha em vários pontos do casco considerando a profundidade e a maré simulada. Exibir alerta de baixa folga e simular encalhe e recuperação quando houver contato.
- Validar a passagem pelo canal, aproximações laterais sobre bancos e o efeito de mudar o calado na mesma posição. Manter separadas as colisões atuais com terra e a futura batimetria.
