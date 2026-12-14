# Como contribuir com o LogicQuest

Para relatar um erro, descreva os passos para reproduzi-lo, o resultado esperado e o observado. Informe o navegador e, se aplicável, a linguagem e o nível da missão. Remova dados pessoais das capturas.

## Prepare o ambiente

Use Node.js 26.13.1 e pnpm 11.25.0. Crie uma branch a partir de `main` e execute na raiz do projeto

```sh
pnpm install --frozen-lockfile
pnpm db:local
```

Mantenha o banco em execução. Em outro terminal, confirme que o arquivo `.env` aponta para um banco local de desenvolvimento antes de executar

```sh
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Consulte o [README](README.md) para configurar serviços externos. Mantenha credenciais, dados de jogadores e arquivos locais fora do Git.

## Valide a mudança

- Execute `pnpm lint`, `pnpm format:check`, `pnpm typecheck` e `pnpm test`.
- Para alterações nas missões, execute `pnpm test:lessons` e confira os exemplos nas cinco linguagens.
- Para mudanças no banco, inclua a migração do Prisma e execute `pnpm test:db` em um banco descartável.
- Para alterações visuais, verifique os temas claro e escuro em telas pequenas e grandes. Execute `pnpm test:interface` e `pnpm test:mobile` com o Playwright configurado.

## Envie um pull request

Explique o problema, a solução e os testes executados. Inclua capturas para mudanças visuais e um teste de regressão para correções de erros sempre que possível.

O código original segue a [GNU GPL v3](LICENSE). Ao adicionar uma fonte sob a [SIL OFL 1.1](LICENSES/OFL-1.1.txt), inclua a origem, os avisos de autoria e a licença fornecida pelo autor junto aos arquivos da fonte.
