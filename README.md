# LogicQuest

Plataforma educativa de lógica de programação com progressão por missões. O catálogo público apresenta as trilhas e os objetivos dos capítulos. Na área do jogador, a sessão identifica o perfil e o PostgreSQL mantém a escolha de linguagem, o progresso e o histórico de cada conta.

## Contribuições e licenças

Consulte o [guia de contribuição](CONTRIBUTING.md) para preparar o ambiente e testar alterações.

O código original do LogicQuest segue a [GNU GPL versão 3](LICENSE) (`GPL-3.0-only`). Dependências e materiais de terceiros mantêm suas licenças.

A [SIL Open Font License 1.1](LICENSES/OFL-1.1.txt) se aplica apenas a arquivos de fonte identificados com essa licença. Atualmente o projeto usa fontes do sistema e não distribui arquivos de fonte.

## Instalação e desenvolvimento

Ambiente validado no Windows com Node.js 26.13.1 e PNPM 11.25.0. Verifique as versões com `node --version` e `pnpm --version`. Se o PNPM estiver ausente, instale-o pelo [guia oficial](https://pnpm.io/installation) e selecione a versão indicada no campo `packageManager`.

```sh
pnpm install --frozen-lockfile
pnpm db:local
```

Com o banco local em execução, abra um segundo terminal no mesmo diretório.

```sh
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Abra [localhost na porta 3000](http://localhost:3000). A página inicial e o teste HTTP consultam o catálogo no banco.

## Verificação

| Comando                             | Finalidade                                                                       |
| ----------------------------------- | -------------------------------------------------------------------------------- |
| `pnpm lint`                         | Análise estática de JavaScript, TypeScript e hooks do React                      |
| `pnpm format` / `pnpm format:check` | Aplicação e verificação da formatação                                            |
| `pnpm build`                        | Compilação do cliente e servidor, geração das rotas e checagem estrita dos tipos |
| `pnpm typecheck`                    | Checagem isolada de tipos                                                        |
| `pnpm test`                         | Build seguido de teste HTTP local da página renderizada, CSS e cenário           |
| `pnpm preview`                      | Inspeção local do último build                                                   |
| `pnpm start`                        | Servidor Node.js da versão compilada                                             |
| `pnpm test:release`                 | Teste HTTP do servidor de produção, cache e tamanho dos arquivos                 |
| `pnpm test:mobile`                  | Navegação, teclado e telas públicas entre 320 e 1280 px                          |

## Build e operação

Use a versão do pnpm indicada no projeto. Em um ambiente novo, defina as variáveis do arquivo `.env.example` no servidor. Mantenha o banco e os segredos fora dos arquivos públicos. Faça backup do PostgreSQL antes de atualizar uma instalação existente.

```sh
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm build
pnpm test:release
pnpm start
```

O processo em `scripts/production.mjs` usa `dist/server/server.js` para renderizar páginas e serve arquivos versionados de `dist/client/assets` com compressão e cache. Mantenha as dependências instaladas e execute na raiz do projeto. O padrão local é `HOST=127.0.0.1`, `PORT=3000` e `BETTER_AUTH_URL=http://localhost:3000`. Use essa mesma origem no navegador.

Para publicação, configure HTTPS em um proxy reverso, mantenha a porta interna protegida e ajuste `BETTER_AUTH_URL` para a origem pública exata. Preserve os cabeçalhos Host e Origin. O servidor restringe POST à origem configurada, limita o corpo das requisições a 128 KiB, gera um nonce por resposta para scripts e desabilita o cache das páginas privadas. Configure SMTP para recuperação de senha e uma instância dedicada do Judge0 antes de receber alunos. Verifique o serviço de e-mail, a retenção dos envios e a limitação de requisições no proxy.

O build gera um módulo separado para o editor e carrega a gramática da linguagem ativa apenas quando necessária. O teste de produção verifica o limite de 500 kB por arquivo JavaScript do cliente. Para repetir a verificação das dependências, rode `pnpm audit`.

## Arquitetura

TanStack Start integra renderização no servidor e hidratação do React no navegador. TanStack Router gera a árvore tipada em `src/routeTree.gen.ts` a partir dos arquivos de rota. O plugin do React é carregado depois do Start. O Tailwind CSS 4 usa a integração oficial com Vite 8.

| Caminho                | Responsabilidade                                                                                                                                                                        |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/routes/`          | Landing page, autenticação, painel, linguagens, mapa e perfil                                                                                                                           |
| `src/features/player/` | Funções de servidor, autorização e consultas do catálogo e do progresso                                                                                                                 |
| `src/router.tsx`       | Criação do roteador e registro dos tipos                                                                                                                                                |
| `src/components/ui/`   | Componentes reutilizáveis. O separador adapta o padrão horizontal pontilhado do [Separator do 8bitcn](https://www.8bitcn.com/docs/components/separator) a um elemento decorativo nativo |
| `src/styles/app.css`   | Tailwind, tokens de tema e layout responsivo                                                                                                                                            |
| `public/vale.png`      | Ilustração original em pixel art servida pela aplicação                                                                                                                                 |
| `tests/`               | Verificação do build pelo ponto de entrada HTTP                                                                                                                                         |

## PostgreSQL e Prisma

No Windows x64, execute `pnpm db:local` em um terminal dedicado. No primeiro uso, o comando cria um cluster PostgreSQL 18 persistente em `.local/postgres`, cria o banco `logicquest` e grava em `.env` uma senha aleatória. O servidor escuta apenas em `127.0.0.1:55432` e usa autenticação SCRAM. Inicie-o novamente com o mesmo comando nas próximas sessões.

Para usar um PostgreSQL administrado separadamente, copie `.env.example` para `.env` e ajuste `DATABASE_URL` para o banco desejado. O usuário de migrations precisa criar tabelas, índices e restrições. Execute no diretório do projeto:

```sh
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm test:db
```

`db:migrate` aplica migrations versionadas. Para criar uma nova migration em desenvolvimento, use `pnpm db:migrate:dev --name nome_da_mudanca` com um usuário que possa criar o banco temporário de comparação. O cliente Prisma gerado é local e também é regenerado pelo build.

O seed transacional identifica cada registro por uma chave estável e pode ser repetido. Insere cinco linguagens, quatro capítulos, cem níveis conceituais, 500 desafios, 1.000 casos visíveis, 500 casos ocultos e sete conquistas. O conteúdo em `prisma/lessons/` é gravado no PostgreSQL. A chave de cada caso inclui a posição no exercício para que uma nova execução atualize o catálogo e preserve o histórico dos jogadores.

### Acesso aos dados

- `prisma/schema.prisma` e `prisma/migrations/` definem entidades, chaves compostas, índices e histórico de alterações.
- `src/application/` contém os contratos de repositório e os casos de uso para consultar linguagens, consultar níveis por capítulo e selecionar a linguagem de um perfil existente.
- `src/infrastructure/database/` implementa esses contratos com Prisma. A escolha de linguagem atualiza o perfil e abre a trilha na mesma transação. Voltar a uma trilha conserva seu progresso. O chamador cria o cliente uma vez por ciclo de vida do serviço e encerra a conexão com `$disconnect()`.
- Conclusões e tentativas são vinculadas ao jogador, linguagem e desafio. O histórico de XP identifica cada evento por uma chave única por jogador. Esses registros permitem calcular desbloqueios, pontuação acumulada e estatísticas nas fases de aprendizagem e gamificação.
- `pnpm test:db` executa um teste Vitest contra o banco de desenvolvimento configurado e populado. Cria um usuário de teste com UUID aleatório, verifica escrita, leitura após reconexão, seleção repetida e falha por chave estrangeira, e remove o usuário ao final.

## Autenticação

Com PostgreSQL em execução, aplique `pnpm db:migrate` e `pnpm db:generate`. Execute `pnpm dev` e abra [Minha conta](http://localhost:3000/conta). O servidor exige uma sessão para consultar essa rota. Visitantes são encaminhados ao login e podem abrir o cadastro ou a recuperação de senha.

O cadastro cria o usuário e o perfil juntos. Better Auth calcula o hash da senha e usa o adaptador Prisma para persistir a credencial e as sessões. A migration é aditiva e preserva as trilhas existentes. As contas aceitam senhas de 12 a 128 caracteres. A sessão usa cookie assinado HttpOnly com SameSite=Lax, Secure em HTTPS e prazo de sete dias. O logout revoga a sessão atual. Redefinir a senha revoga as sessões do jogador.

### Variáveis do servidor

| Variável             | Uso                                                                                                                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `BETTER_AUTH_URL`    | Origem pública exata, por padrão `http://localhost:3000`. Use HTTPS fora do loopback.                                                                                                                  |
| `BETTER_AUTH_SECRET` | Segredo aleatório de pelo menos 32 caracteres, estável entre reinicializações. O comando `pnpm db:local` provisiona o segredo local. Em uma instalação própria, gere-o com um gerenciador de segredos. |
| `SMTP_URL`           | Servidor de envio. Use `smtps://usuario:senha@servidor:465` ou SMTP com STARTTLS. Codifique caracteres especiais da credencial na URL.                                                                 |
| `MAIL_FROM`          | Endereço remetente autorizado pelo provedor SMTP.                                                                                                                                                      |

O formulário de recuperação envia um link de uso único com validade de 15 minutos. O token viaja no fragmento do link e é enviado à API no corpo da requisição. O servidor guarda o identificador de verificação com hash. A resposta pública é genérica para endereços conhecidos e desconhecidos. Sem configuração de e-mail, a recuperação responde com indisponibilidade. Falhas de entrega são registradas no servidor sem incluir endereço, senha ou token.

O endpoint aceita as operações usadas pela interface, valida os campos no servidor, confere a origem e limita tentativas no PostgreSQL. A limitação considera o endereço do par de rede fornecido pelo servidor. Em uma implantação atrás de proxy, os clientes do mesmo proxy podem compartilhar a cota.

### Validação no navegador

Com o banco de desenvolvimento migrado, rode `pnpm build` e `pnpm test:auth`. O Playwright inicia o servidor de produção na porta 3417, usa Edge no Windows (Chromium nas demais plataformas) e recebe a mensagem de recuperação em SMTP de teste na porta 25268. A suíte cria um usuário temporário e remove os dados da conta ao terminar. A massa de teste usa endereços do domínio reservado `example.invalid`.

## Interface do jogador

Após o login, `/dashboard` mostra a trilha ativa, o último nível acessado, a experiência acumulada, os dias de estudo e as conquistas. A seleção em `/linguagens` mantém as trilhas independentes. Em `/mapa`, expanda um nível para consultar seu objetivo. O perfil em `/perfil` apresenta as trilhas iniciadas, a taxa de acerto sobre todos os envios, as dez respostas mais recentes e as conquistas.

A sequência considera dias com envio de resposta no fuso de São Paulo, terminando hoje ou ontem. O mapa salva o último objetivo consultado em cada linguagem no PostgreSQL. A consulta de um objetivo preserva o estado de conclusão e os pré-requisitos do nível.

Execute `pnpm test:interface` depois do build, com o banco de desenvolvimento migrado e populado. A suíte usa o Edge no Windows, cria uma conta e uma linguagem temporárias para testar diferentes estados do mapa, insere registros de atividade e remove os dados de teste ao encerrar. Execute as suítes Playwright em sequência, pois compartilham a porta 3417.

## Missões e progressão

Escolha Python, JavaScript, TypeScript, Java ou C# em `/linguagens`. No mapa, abra o nível 1. Cada missão apresenta teoria, exemplo, duas dicas progressivas e um trecho na linguagem ativa. A lacuna exercita a sintaxe. Os dois casos pedem que o aluno aplique o conceito às entradas indicadas, que podem diferir dos valores do trecho. Considere definidos os parâmetros, tipos e coleções usados nos fragmentos.

| Níveis   | Conteúdo                                                                      |
| -------- | ----------------------------------------------------------------------------- |
| 1 a 25   | Sequências, valores, operadores, decisões e primeiros laços                   |
| 26 a 50  | Controle de fluxo, listas, textos, funções e agrupamento                      |
| 51 a 75  | Matrizes, mapas, validação, recursão, busca, ordenação e objetos              |
| 76 a 100 | Estruturas de dados, grafos, complexidade, programação dinâmica e estratégias |

O servidor valida a sessão, a trilha selecionada e a sequência de conclusões a cada consulta e envio. A rota `/missao/$languageId/$number` redireciona ao mapa quando a missão está bloqueada. Abrir a missão registra o início. Há duas maneiras de avançar. No exercício guiado, acerte a lacuna e os dois casos no mesmo envio. No editor, escreva um programa aprovado nos três casos. Ambos compartilham a mesma conclusão e as mesmas recompensas.

Cada tentativa vale 100 pontos se completa ou zero se incompleta. As tentativas são ilimitadas. O PostgreSQL registra a tentativa e a conclusão na mesma transação. Reenviar a mesma tentativa com o mesmo identificador preserva um só registro. Revisar uma missão concluída preserva os desbloqueios, mesmo após um erro. Cada linguagem mantém seu próprio progresso.

Com o banco de desenvolvimento atualizado, execute `pnpm test:lessons` para percorrer todas as trilhas com os gabaritos do banco e testar bloqueios, concorrência e isolamento entre jogadores. Após `pnpm build`, execute `pnpm test:progress` para testar no navegador uma tentativa parcial, correção, acesso por URL, recarga, troca de linguagem e perfil. As duas suítes removem as contas de teste ao terminar.

## Editor e execução isolada

Na tela da missão, abra **Editor de código**. O [CodeMirror](https://codemirror.net/docs/ref/) é carregado sob demanda, com o modelo, realce, numeração e recuo da linguagem ativa. O editor mantém o texto ao alternar entre os modos da mesma página. Recarregar a página descarta alterações locais. A tecla Tab indenta o código. Use Esc e depois Tab para sair do editor pelo teclado.

Cada programa lê uma linha da entrada padrão e imprime apenas o resultado. O formato descrito em `prisma/lessons/programs.ts` é específico de cada nível. O editor apresenta os dois exemplos públicos. Marque a autorização de envio para habilitar os botões.

- **Executar** usa a entrada de teste selecionada ou editada e exibe a saída e os diagnósticos. Não grava tentativa na conta.
- **Enviar resposta** executa três vezes com entradas definidas pelo servidor. A correção normaliza quebras de linha e ignora uma quebra final. Espaços e maiúsculas importam. O servidor exibe o resultado esperado em caso de erro nos exemplos públicos. O caso oculto informa apenas se passou. O banco guarda código, feedback, pontuação e progresso. Falhas de comunicação com o provedor não reprovam o aluno.

### Provedor e limites

A interface `CodeRunner` em `src/application/execution.ts` separa a avaliação do adaptador HTTP em `src/infrastructure/execution/judge.server.ts`. O [Judge0 CE](https://ce.judge0.com/) permite controlar recursos por execução e consultar o resultado de forma assíncrona. A [API pública do Piston](https://github.com/engineer-man/piston#public-api) exige autorização prévia. O backend do LogicQuest envia o código e a entrada ao provedor e compara a saída localmente. O código dos jogadores nunca é executado no processo da aplicação.

O padrão para desenvolvimento é a demonstração pública do Judge0 em `https://ce.judge0.com`. Código e entradas são compartilhados com esse serviço, que pode armazená-los. Não inclua segredos nem dados pessoais. A disponibilidade e as cotas dependem do provedor. Para produção configure uma instância isolada e atualizada em `JUDGE0_URL`, confirme a política de retenção e defina `JUDGE0_TOKEN` no servidor se a instância usar X-Auth-Token. O adaptador aceita HTTPS e permite HTTP apenas em loopback. Confira os IDs disponíveis na instância antes da implantação.

| Linguagem  | Ambiente de referência | ID Judge0 |
| ---------- | ---------------------- | --------- |
| Python     | Python 3.12            | 100       |
| JavaScript | Node.js 22             | 102       |
| TypeScript | TypeScript 5.6         | 101       |
| Java       | JDK 17                 | 91        |
| C#         | Mono 6.6               | 51        |

O adaptador solicita rede desativada, 3 segundos de CPU, 6 segundos de tempo total, 256 MiB, até 48 processos ou threads e arquivos de até 64 KiB. A espera por resposta expira em até 25 segundos por caso. Cada conta tem uma janela de 15 execuções por minuto. Um teste livre consome uma execução e um envio consome três. O servidor limita o código a 16.000 caracteres, a entrada livre a 1.024 e cada saída exibida a 4.096.

### Testes da execução

- `pnpm test:execution` usa PostgreSQL e um executor de teste local para conferir as 500 missões, validação, permissões, cota, sigilo dos casos ocultos e persistência.
- `pnpm test:sandbox` envia modelos com operações aritméticas ao Judge0 nas cinco linguagens. Exige acesso à rede.
- `pnpm test:editor` usa o build atual, PostgreSQL, Playwright e o Judge0 real. Testa edição, erro de sintaxe, execução livre, avaliação e avanço em Python. Execute depois de `pnpm build`.

## Experiência e conquistas

Para atualizar uma instalação existente, execute `pnpm db:generate`, `pnpm db:migrate` e `pnpm db:seed`. O seed reconhece as aprovações anteriores com base nos envios registrados. O XP é associado à primeira aprovação pela data original. Conquistas reconhecidas de forma retroativa recebem a data da concessão. Testes livres anteriores à Fase 7 não deixaram registro de execução.

| Evento             |               XP | Frequência                                                     |
| ------------------ | ---------------: | -------------------------------------------------------------- |
| Aprovação          | 10, 20, 30 ou 40 | Uma vez por missão e linguagem, conforme o capítulo            |
| Novo conceito      |                5 | Uma vez por número de nível entre todas as linguagens          |
| Acerto de primeira |                5 | Primeiro envio aprovado sem envio incorreto anterior na missão |
| Sequência          |               15 | A cada cinco níveis da mesma linguagem                         |
| Capítulo           |               50 | Ao concluir os níveis 25, 50, 75 e 100 em cada trilha          |
| Domínio            |              100 | Ao completar uma trilha                                        |

Os bônus se acumulam. Por exemplo, a primeira missão concluída de primeira vale 20 XP. A mesma missão em outra linguagem vale 15 XP se o primeiro envio também estiver correto. Revisões, reenvios e testes livres não rendem XP adicional. As tentativas incorretas preservam o saldo. A transação da resposta bloqueia o perfil, registra a conclusão e grava os eventos com chave única por jogador. O servidor calcula os valores a partir da missão e do histórico do jogador.

O primeiro nível de jogador exige 100 XP para avançar. Cada faixa seguinte exige mais 25 XP que a anterior. O nível cresce sem teto. Os títulos começam em Novato e mudam nos níveis 2, 4, 8, 14, 22 e 30. A tabela de títulos e as regras estão em `src/application/rewards.ts`.

- `/conquistas` exibe sete insígnias, requisitos, progresso e datas. O primeiro programa executado sem erro técnico libera a insígnia de execução, inclusive em teste livre. A sequência de estudos conta um dia por data com envio, inclusive revisões e erros. O recorde e as insígnias permanecem após uma pausa.
- `/perfil` exibe taxa de acerto, progresso por linguagem, total de dias e recorde. Em `/historico`, cada página reúne até 12 envios com linguagem, modo, missão, resultado e detalhamento de XP.
- `/ranking` lista os 50 primeiros jogadores com pelo menos uma conclusão e mostra a posição da conta autenticada mesmo fora do grupo. A ordem considera XP e depois missões concluídas. Empates completos dividem a posição. O placar usa o nome de jogador e omite e-mail, código, identificadores e histórico individual.

Com o banco atualizado, rode `pnpm test:rewards` e `pnpm test:lessons` para verificar níveis, datas, empates, recuperação de dados, concorrência e saldo acumulado nas cinco trilhas. Após o build, `pnpm test:game` verifica a jornada autenticada no navegador. `pnpm test:execution` cobre as recompensas do editor com o executor de teste.

As suítes de navegador compartilham o limite de cinco cadastros por minuto por endereço de origem. Se o cadastro retornar HTTP 429 após várias rodadas, aguarde um minuto antes de repetir. A remoção das contas temporárias preserva a proteção contra excesso de tentativas.
