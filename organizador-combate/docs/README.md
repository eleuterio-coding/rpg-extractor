# Organizador de Combate 2.0 Alpha 1

Fundação D&D 2024 manual, não homologada como motor integral de regras. ES modules nativos, CSS, motor puro, schema de workspace v1 (combate v2), IndexedDB v1 e interface separada. Sem build, servidor ou dependências externas. Fichas abertas por padrão; modo Painel opcional. Reforços, compêndio e automações avançadas pertencem às próximas fases.

Migração: lê rpg-organizador-combate:v1 apenas quando não existe workspace. Valida v1/v2, grava backup bruto e workspace atomicamente, não modifica nem apaga o original. Dados inválidos bloqueiam gravação. Feche a página legada antes de migrar. O arquivo legacy/v1.2/index.html usa a chave antiga, sem sincronização com a Alpha. O histórico volátil da versão antiga não pode ser recuperado. Até 50 estados para desfazer após recarregar. Revisão otimista impede sobrescrita por outra aba. Limpeza de dados do navegador pode eliminar o banco. Sem exportação JSON.

Testes: npm test (sem instalar dependências); tests/browser.html testa IndexedDB real em banco descartável. Testes do motor/schema executados no runtime JavaScript durante implementação: 39/39. Teste real de navegador ainda pendente. Validar cadastro, edição, arraste mouse/toque/teclado, dois modos, recarga, desfazer, duas abas. Referência futura: SRD 5.2.1, https://www.dndbeyond.com/srd. Sem conteúdo comercial incorporado.
