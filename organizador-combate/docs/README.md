# Organizador de Combate 2.0 Alpha 1

Fundação D&D 2024 manual, não homologada como motor integral de regras. ES modules nativos, CSS, motor puro, schema de workspace v1 (combate v2), IndexedDB v1 e interface separada. Sem build, servidor ou dependências externas. Fichas abertas por padrão; modo Painel opcional. Reforços, compêndio e automações avançadas pertencem às próximas fases.

Migração: lê rpg-organizador-combate:v1 apenas quando não existe workspace. Valida v1/v2, grava backup bruto e workspace atomicamente, não modifica nem apaga o original. Dados inválidos bloqueiam gravação. Feche a página legada antes de migrar. O arquivo legacy/v1.2/index.html usa a chave antiga, sem sincronização com a Alpha. O histórico volátil da versão antiga não pode ser recuperado. Até 50 estados para desfazer após recarregar. Revisão otimista impede sobrescrita por outra aba. Limpeza de dados do navegador pode eliminar o banco. Sem exportação JSON.

Testes: npm test (sem instalar dependências); tests/browser.html testa IndexedDB real em banco descartável. Testes do motor/schema executados no runtime JavaScript durante implementação: 39/39. Teste real de navegador ainda pendente. Validar cadastro, edição, arraste mouse/toque/teclado, dois modos, recarga, desfazer, duas abas. Referência futura: SRD 5.2.1, https://www.dndbeyond.com/srd. Sem conteúdo comercial incorporado.

## Alpha 2 — motor de combate

Workspace v2, combate v3. Migração atômica da Alpha 1 com backup alpha1-backup e incremento da revisão. Mantém até 50 snapshots, incluindo antigos. Turno anterior reverte todas as alterações desde a última transição de turno, explícita ou automática, sem cruzar início, encerramento ou limpeza do encontro. Reforços entram agora ou na próxima rodada; invocação vinculada usa iniciativa do dono e turno imediatamente posterior, entrada adiada se o turno dele já passou (salvo durante turno de outra invocação vinculada). Vínculo de um nível; outras habilidades usam entrada independente e decisão manual. Remoção do dono desvincula dependentes. Derrotar é decisão manual, PV zero não implica remoção. Oculto é marcação do Mestre; não existe tela de jogador nem controle de acesso nesta fase. Duplicação cria instâncias independentes com PV máximos, sem temporários ou condições. Iniciativa coletiva exige confirmação de criaturas idênticas e resultado igual; arraste resolve empates. Vantagem e desvantagem simultâneas se cancelam; iniciativa fixa ajusta ±5. Pausa bloqueia avanço explícito, mas permite gestão manual. Referências: https://www.dndbeyond.com/sources/dnd/br-2024/playing-the-game e https://www.dndbeyond.com/sources/dnd/br-2024/dms-toolbox e https://www.dndbeyond.com/sources/dnd/br-2024/spell-descriptions. Testes automatizados motor/schema: 71/71 executados. Não homologado como motor integral D&D 2024.

Suite de navegador atualizada com 10 verificações IndexedDB, incluindo migração da Alpha 1. Não executada nesta sessão; acesso de rede ao GitHub pelo ambiente de navegador indisponível.

## Alpha 2.1 — ficha reduzida

Ficha visível: nome, tipo, CA, iniciativa, bônus, PV, seis atributos, modificadores, salvaguardas, tamanho/tipo/alinhamento e deslocamento. Dados anteriores não exibidos continuam armazenados; editar não os apaga. Modificador calculado pela regra D&D 2024 (1–30) e somente leitura; salvaguarda padrão igual ao modificador, sem presumir proficiência. Ajuste manual persiste até apagar o valor (restaura cálculo). Em dados antigos, salvaguarda diferente do modificador calculado é tratada como manual. Atributos antigos fora de 1–30 precisam ser corrigidos ao editar; não são apagados na leitura. Entrada de reforço, invocação e configuração de iniciativa fixa permanecem em controles operacionais fora da ficha. Referência: https://www.dndbeyond.com/sources/dnd/br-2024/playing-the-game. Testes executados: 71/71 verificações aprovadas de regressão; 50/50 de atributos. Navegador não testado nesta sessão.

## Alpha 2.2 — combate manual simplificado

Iniciativa inserida manualmente; removidos da interface rolagens, seleção coletiva, vantagem/desvantagem e iniciativa fixa. Código e valores históricos de iniciativa preservados para compatibilidade, sem controles ativos na interface. Cadastro e ficha em colunas responsivas. Armas dos inimigos: nome, bônus de ataque, dano textual e alcance, sem rolagem ou aplicação automática. Campo aditivo weaponAttacks, valor padrão [], preservado em duplicação, undo e recarga. Texto legado de ações não é automaticamente classificado como arma. Testes: 71 de regressão + 50 de atributos + 13 de armas executados. Navegador não executado.

## Alpha 2.3 — tamanho e deslocamento

Campo combinado substituído por seleção de tamanho D&D; tamanho reconhecível no início de identidade legada (português/inglês) é recuperado automaticamente, sem apagar o texto original. Identidades não reconhecidas deixam tamanho vazio. Tipo de combatente (Jogador/Aliado/Inimigo/Neutro) continua como categoria operacional. Testes executados: 134 regressões e 16 novas verificações. Navegador não executado.

## Alpha 2.4 — inicialização e atributos

Bundle único versionado, gerado dos módulos com npm run build, evita mistura de módulos em cache. Inicialização mostra falhas e oferece recarga; banco e schemas mantidos. MOD é somente leitura, atualizado em input/change com sinal explícito; salvaguarda manual mantida. Testes: 150 regressões e 30 interações simuladas com DOM e persistência em memória (motor/schema reais). Bundle verificado por sintaxe. Navegador físico e IndexedDB real não executados; causa exata do problema relatado não reproduzida no ambiente simulado.

## Alpha 2.5 — tipo de ataque e bônus

Armas: corpo a corpo (FOR), à distância (DES). Bônus base calculado por atributo, editável como total com ajuste adicional preservado ao alterar atributo; apagar o total restaura o base. Ao mudar tipo, ajuste volta a zero. Armas legadas sem tipo preservam bônus original até classificação manual. Sem proficiência presumida, sem rolagens. Testes: 27/27 verificações aprovadas de armas, 34/34 interações simuladas. Navegador real não executado.

## Alpha 2.6 — iniciativa padrão

Novos combatentes usam MOD de DES como valor inicial de iniciativa e bônus; ambos acompanham DES até edição manual. Apagar um campo e sair dele restaura padrão. Sem DES, iniciativa inicial 0 e bônus vazio. Iniciativa já cadastrada não é recalculada ao abrir edição; invocações mantêm iniciativa do invocador. Iniciativa real continua sendo resultado de dado físico mais bônus; nenhum dado virtual. Testes de motor: 71/71 verificações aprovadas; 7/7 verificações de iniciativa padrão aprovadas; 41/41 interações simuladas. Navegador real não executado.

## Alpha 2.7 — painel compacto

No modo Painel, a coluna central exibe tabela com todos os combatentes na ordem corrente: nome, iniciativa, PV totais, PV atuais (temporários sinalizados), ataques de armas dos inimigos (nome, tipo, bônus, dano e alcance). Fichas completas recolhidas ao entrar no Painel e ao carregar a página; clicar no nome na tabela ou lista lateral abre/recolhe uma ficha; não abre automaticamente ao mudar turno. Controles anteriores disponíveis na ficha aberta, Todas as fichas mantém comportamento anterior. Preferência de modo preservada; abertura de ficha é estado transitório. Testes: 56/56 interações simuladas. Motor, banco e schemas não modificados. Navegador real não executado.

## Alpha 2.8 — painel visual

Mantém as cinco colunas e fichas recolhidas. Iniciativa em bloco destacado, PV máximos e atuais em números grandes e barra proporcional; cores indicam faixas de PV (acima de 50%, até 50%, até 25%, zero), apenas referência visual, sem efeitos mecânicos. Ataques separados em blocos por arma com nome, tipo, bônus, dano e alcance. Turno atual e estados sinalizados em texto. Tabela com rolagem horizontal em telas estreitas. Testes: 64/64 interações simuladas executadas; sem alteração do motor ou banco. Navegador real não executado.

## Alpha 2.9 — refinamento visual

Tabela preservada com acabamento escuro azul-dourado, monogramas por combatente, acentos de categoria, turno destacado, percentual e barra de PV, cartões compactos por arma e estado vazio. Coluna central ampliada em desktop; rolagem horizontal em telas estreitas. Sem dependências externas ou imagens remotas. Nenhuma alteração no motor, banco ou regras. Testes: 69/69 interações simuladas aprovadas; aparência no navegador real não verificada.

## Alpha 2.10 — tabela tática contínua

Uma linha por combatente e cinco colunas fixas proporcionais. Cabeçalho único, linhas alternadas, bordas discretas, turno atual em dourado, PV com barra e percentual. Armas em linhas compactas dentro da última célula, sem cartões independentes; valores ausentes aparecem como —. Em telas estreitas a tabela mantém suas colunas e usa rolagem horizontal. Layout central ampliado sem mudar motor, persistência ou dados. 71/71 interações simuladas aprovadas. Renderização real não verificada.

## Alpha 2.11 — destaque das informações

Tabela contínua com separação vertical e horizontal, cabeçalhos diferenciados, iniciativa dourada, PV totais azuis, PV atuais em destaque por faixa de vida e métricas de armas em três campos distintos (ataque dourado, dano coral, alcance azul). Turno em destaque e ficha recolhida por padrão. Tabela mantém cinco colunas e uma linha por combatente. Rótulo de PV acessível e tipo de arma não definido explícito. Sem mudanças no motor, dados ou persistência. 75/75 verificações simuladas de interface aprovadas; renderização real não verificada.

## Alpha 2.12 — encontro preparado: A Patrulha da Presa de Ferro

Quatro orcs usando blocos SRD 5.2.1 Tough Boss, Berserker e Tough (1,750 XP). Acesso por ?encontro=patrulha-presa-de-ferro, IndexedDB independente, carga inicial apenas se não houver estado; não lê nem altera o banco principal. Sem jogadores fictícios ou iniciativa rolada. Ações especiais e traços guardados em campos legados, aplicação manual pelo Mestre. Testes: 75 regressões simuladas de interface, 11 verificações do encontro e 1 simulação de abertura com banco isolado. Navegador real não executado.

### Atribuição
This work includes material taken from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode. Translated and adapted for the encounter (NPCs portrayed as orcs; no additional species traits).
