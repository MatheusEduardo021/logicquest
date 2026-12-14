import { code, type Language } from './model'

// Uma segunda pista aplica a mesma construção a um exemplo menor.
export function syntaxHint(level: number, language: Language) {
  const sample = (py: string, js: string, java: string, cs: string, ts = js) =>
    code(py, js, ts, java, cs)[language]
  const int = sample(
    'x = ',
    'const x = ',
    'int x = ',
    'var x = ',
    'const x: number = ',
  )
  const bool = sample(
    'ok = ',
    'const ok = ',
    'boolean ok = ',
    'bool ok = ',
    'const ok: boolean = ',
  )
  const equals = sample('==', '===', '==', '==')
  const size = sample('len(a)', 'a.length', 'a.length', 'a.Length')
  const min = sample('min', 'Math.min', 'Math.min', 'Math.Min')
  const max = sample('max', 'Math.max', 'Math.max', 'Math.Max')
  const add = sample('append', 'push', 'add', 'Add')
  const codeHints: Record<number, string> = {
    1: sample(
      'Em dobro = 3 * 2, o asterisco multiplica. Atualize a própria posição.',
      'Se x vale 3, x *= 2 guarda 6 em x. O operador combina produto e atribuição.',
      'Em int x = 3, a instrução x *= 2 substitui x por 6.',
      'Após var x = 3, a instrução x *= 2 mantém o tipo inteiro e guarda 6.',
      'Com let x: number = 3, a operação x *= 2 atualiza o número para 6.',
    ),
    2: sample(
      'print("Oi") escreve Oi e encerra a linha.',
      'console.log("Oi") envia uma mensagem ao console.',
      'System.out.println("Oi") encerra a linha após escrever Oi.',
      'Console.WriteLine("Oi") escreve Oi seguido de uma quebra de linha.',
      'console.log aceita uma variável declarada como string.',
    ),
    3: sample(
      'Em "0" + "3", os dois operandos são str. O resultado mantém o zero.',
      'Quando um operando é string, + concatena. "0" + 3 produz "03".',
      'String s = "0" + 3 guarda o texto "03".',
      'string s = "0" + 3 produz "03".',
      'const s: string = "0" + "3" guarda dois caracteres.',
    ),
    4:
      int +
      '5 associa o nome x ao valor 5. Troque o literal pelo nome de outra variável.',
    5:
      'Após ' +
      sample(
        'x = 2',
        'let x = 2',
        'int x = 2',
        'var x = 2',
        'let x: number = 2',
      ) +
      ', x += 1 guarda 3.',
    6: sample(
      'O tipo bool usa inicial maiúscula nos dois literais, como False.',
      'Os literais booleanos usam minúsculas, como false.',
      'boolean livre = false representa um espaço ocupado.',
      'bool livre = false indica que o espaço está ocupado.',
      'const livre: boolean = false guarda um valor lógico.',
    ),
    7: int + '2 + 3 junta duas quantidades e guarda 5.',
    8: int + '2 - 3 guarda -1. A ordem das parcelas importa.',
    9: int + '3 * 5 representa três grupos de cinco.',
    10: sample(
      '7 // 2 produz 3. A barra simples produziria 3.5.',
      'Math.floor(7 / 2) arredonda 3.5 para baixo.',
      'Com int x = 7 / 2, ambos os operandos são inteiros e a parte fracionária é descartada.',
      'var x = 7 / 2 infere int e guarda 3. Com 7.0, o resultado seria fracionário.',
      'O tipo number admite frações. Math.floor(7 / 2) conserva três grupos completos.',
    ),
    11: int + '9 % 4 guarda 1, a sobra de dois ciclos completos.',
    12: int + '(1 + 2) * 3 vale 9. Resolva primeiro os parênteses.',
    13: sample(
      'input() lê uma linha como texto e remove a quebra final.',
      'Para linhas = ["a","b"], shift() retira "a" do início do array.',
      'Use um Scanner. nextLine() preserva espaços até o fim da linha.',
      'Console.ReadLine() pode devolver null no fim da entrada. O operador ?? fornece uma alternativa.',
      'Em um array string[], shift() pode devolver undefined se não houver linha.',
    ),
    14: sample(
      'int("03") converte os dois caracteres no número 3.',
      'Number("03") torna a próxima soma numérica.',
      'Integer.parseInt("03") devolve o inteiro 3.',
      'int.Parse("03") devolve o inteiro 3.',
      'Uma anotação de tipo sozinha não converte texto. Number("03") devolve 3.',
    ),
    15: sample(
      'Em "A" + "/" + "B", cada parcela é uma str.',
      'A expressão "A" + "/" + "B" produz uma string com três caracteres.',
      'String s = "A" + "/" + "B" mantém o separador.',
      'string s = "A" + "/" + "B" mantém o separador.',
      'const s: string = "A" + "/" + "B" inclui a barra.',
    ),
    16:
      bool +
      '2 ' +
      equals +
      ' 2 guarda o resultado da comparação de igualdade.',
    17: bool + '2 < 2 resulta em falso. O empate fica de fora.',
    18:
      bool +
      sample('sol and calor', 'sol && calor', 'sol && calor', 'sol && calor') +
      ' exige duas condições verdadeiras.',
    19:
      bool +
      sample('sol or calor', 'sol || calor', 'sol || calor', 'sol || calor') +
      ' aceita uma ou ambas as condições verdadeiras.',
    20:
      bool +
      sample('not cheio', '!cheio', '!cheio', '!cheio') +
      ' inverte o estado de cheio.',
    21: sample(
      'Em if pago: liberar(), a chamada depende de pago.',
      'Em if (pago) liberar(), a chamada depende de pago.',
      'O teste entre parênteses em if (pago) exige um boolean.',
      'Em if (pago), pago deve fornecer uma condição bool.',
    ),
    22: sample(
      'Alinhe o else com o if que trata a luz ligada.',
      'Um else sem condição trata o caminho restante.',
      'O ramo else atribui um valor à variável String se o teste falhar.',
      'O ramo else garante que cor receba uma string mesmo quando a luz está desligada.',
    ),
    23:
      bool +
      sample(
        '0 <= x <= 2',
        'x >= 0 && x <= 2',
        'x >= 0 && x <= 2',
        'x >= 0 && x <= 2',
      ) +
      ' aceita as duas pontas.',
    24: sample(
      'range(3) fornece 0, 1 e 2.',
      'Em for (let i = 0; i < 3; i++), o teste ocorre antes de cada volta.',
      'O cabeçalho for (int i = 0; i < 3; i++) combina início, teste e avanço.',
      'Em for (var i = 0; i < 3; i++), i assume três valores.',
      'O cabeçalho for (let i: number = 0; i < 3; i++) incrementa i após cada volta.',
    ),
    25:
      'Comece com ' +
      sample(
        'total = 0',
        'let total = 0',
        'int total = 0',
        'var total = 0',
        'let total: number = 0',
      ) +
      '. Em cada volta, total += i preserva as parcelas anteriores.',
    26: sample(
      'Use elif para testar uma faixa se o primeiro teste falhar.',
      'Em else if, o novo teste só ocorre quando o anterior falhou.',
      'Um teste como n >= 60 inclui exatamente 60. O operador ternário escolhe apenas um resultado.',
      'Na expressão cond ? a : b, o valor b pode ser uma nova decisão com >=.',
      'Um segundo ternário pode devolver outra string para o limite inclusivo.',
    ),
    27: sample(
      'O recuo do segundo if coloca o teste de vaga dentro do teste de passe.',
      'As chaves do primeiro if delimitam o bloco que consulta a vaga.',
      'O if externo decide se o ternário da vaga será avaliado.',
      'O if externo protege o acesso ao teste de vaga.',
    ),
    28: sample(
      'Em match, case _ aceita qualquer valor restante.',
      'O ramo default de switch trata valores sem case correspondente.',
      'Em uma expressão switch, default -> fornece o valor restante.',
      'O padrão _ => cobre os valores restantes da expressão switch.',
    ),
    29:
      'Em ' +
      sample(
        'for x in dados',
        'for (const x of dados)',
        'for (int x : dados)',
        'foreach (var x in dados)',
      ) +
      ', break encerra o laço antes da próxima soma.',
    30: sample(
      'while repete enquanto a condição com or for verdadeira.',
      'while reavalia o teste após retirar cada linha do array.',
      'O while pode pedir outro nextInt() quando o valor ainda está fora dos limites.',
      'O while repete a leitura e a conversão em cada passagem.',
    ),
    31:
      'Após ' +
      sample('vistos += 1', 'vistos++', 'vistos++', 'vistos++') +
      ', break mantém a contagem do item encontrado e encerra a busca.',
    32: sample(
      'Um continue antes de soma += x ignora o restante do bloco recuado.',
      'Dentro de for...of, continue salta para o valor seguinte.',
      'No for aprimorado, continue salta para o próximo valor.',
      'No foreach, continue salta para o próximo valor.',
    ),
    33: int + 'itens[0] lê o primeiro elemento. Avance uma posição.',
    34: sample(
      'a[0] = 5 altera o primeiro item da lista.',
      'Mesmo com const a, a[0] = 5 pode trocar um item do array.',
      'Em uma List<Integer>, a.set(0, 5) troca o primeiro item.',
      'Em um int[], a[0] = 5 troca o primeiro número.',
      'Em um number[], a[0] = 5 grava um novo número.',
    ),
    35: sample(
      'Um passo negativo em texto[::passo] começa pelo fim.',
      'No final do cabeçalho do for, i-- recua um índice.',
      'O último índice é length() - 1. Use i-- para voltar.',
      'Comece em Length - 1 e recue com i--.',
    ),
    36: max + '(-2, -7) devolve -2, o maior dos dois.',
    37:
      size +
      ' conta os elementos do vetor a, mesmo quando algum deles vale zero.',
    38: bool + '6 % 2 ' + equals + ' 0 confirma que 6 é par.',
    39:
      'Uma chamada como baixo.' +
      add +
      '(2) coloca o valor no fim do grupo escolhido.',
    40: sample(
      'len("a b") conta três posições.',
      '"a b".length conta três posições.',
      '"a b".length() devolve 3.',
      '"a b".Length devolve 3.',
    ),
    41: sample(
      'texto[0:2] inclui as posições 0 e 1.',
      'texto.slice(0,2) termina antes do índice 2.',
      'texto.substring(0,2) termina antes do índice 2.',
      'texto[0..2] termina antes do índice 2.',
    ),
    42: sample(
      'Após strip(), lower() transforma "AB" em "ab".',
      'Após trim(), toLowerCase() transforma "AB" em "ab".',
      'Em String, toLowerCase() devolve um novo texto em minúsculas.',
      'ToLowerInvariant() evita diferenças de capitalização entre culturas.',
    ),
    43: sample(
      'Em "A,B".split(","), a posição 1 contém B.',
      'Em "A,B".split(","), a posição 1 contém B.',
      'O argumento de split é uma expressão regular. O sinal de dois-pontos é literal.',
      'Split pode receber um caractere separador e devolver um array de textos.',
    ),
    44: bool + 'a ' + equals + ' b compara dois caracteres espelhados.',
    45: sample(
      'A definição def triplo(x): inicia uma função com um parâmetro.',
      'A declaração function triplo(x) nomeia uma função com um parâmetro.',
      'Em static int triplo(int x), o primeiro int descreve a saída.',
      'Em static int Triplo(int x), o tipo antes do nome descreve a saída.',
      'Em function triplo(x: number): number, os tipos descrevem entrada e saída.',
    ),
    46: sample(
      'A segunda posição de def f(a,b) recebe o segundo argumento.',
      'Em (a,b) => a-b, o segundo argumento é subtraído.',
      'Em int f(int a,int b), a posição define qual valor chega a b.',
      'Em int F(int a,int b) => a-b, b é o segundo argumento.',
    ),
    47: sample(
      'Use return dentro do bloco de def para alimentar a próxima chamada.',
      'Uma função com corpo entre chaves usa return para entregar o valor.',
      'Um método int deve devolver um inteiro com return.',
      'Em um método com bloco, return devolve o valor ao chamador.',
    ),
    48: sample(
      'A atribuição a um parâmetro inteiro cria uma nova ligação local.',
      'O parâmetro numérico recebe uma cópia do valor de x.',
      'O parâmetro int é passado por valor.',
      'Sem ref, alterar o parâmetro int preserva a variável do chamador.',
      'O parâmetro number recebe uma cópia do número original.',
    ),
    49: bool + 'x >= 5 aceita o próprio 5 e todos os valores acima dele.',
    50: sample(
      'somas.get("C", 0) fornece zero na primeira visita.',
      'Map.get pode devolver undefined. Nesse caso, ?? 0 inicia a soma.',
      'Map.merge pode usar Integer::sum para combinar o subtotal com o novo valor.',
      'GetValueOrDefault devolve zero para uma chave ausente com valor int.',
    ),
    51:
      int +
      sample('a[0][1]', 'a[0][1]', 'a[0][1]', 'a[0,1]') +
      ' lê a segunda coluna da primeira linha.',
    52:
      sample('a[i][i]', 'a[i][i]', 'a[i][i]', 'a[i,i]') +
      ' percorre a diagonal quando i aumenta.',
    53:
      sample(
        'a[1][2] vira b[2][1].',
        'a[1][2] vira b[2][1].',
        'a[1][2] vira b[2][1].',
        'a[1,2] vira b[2,1].',
      ) + ' Troque a ordem dos índices.',
    54:
      bool +
      sample(
        '0 <= i < 3',
        'i >= 0 && i < 3',
        'i >= 0 && i < 3',
        'i >= 0 && i < 3',
      ) +
      ' permite apenas 0, 1 e 2.',
    55: sample(
      'item["cor"] acessa o valor da chave cor.',
      'item.cor acessa a propriedade cor.',
      'O componente cor de um record fornece o método cor().',
      'O ponto acessa uma propriedade pelo nome exato.',
      'O tipo Item especifica os nomes que podem vir após o ponto.',
    ),
    56: sample(
      'd.get("a", 8) vale 8 se a chave estiver ausente.',
      'mapa.get(k) ?? 8 mantém o zero e usa 8 se a chave faltar.',
      'mapa.getOrDefault(k,8) fornece 8 para uma chave ausente.',
      'Em Dictionary<string,int>, GetValueOrDefault usa o valor padrão de int.',
    ),
    57: sample(
      'Um set cresce com add apenas se o valor for novo.',
      'Set.add inclui um valor. Use has antes de emitir o item.',
      'Set.add devolve true quando o conjunto muda.',
      'HashSet<T>.Add devolve true quando o conjunto muda.',
    ),
    58: sample(
      'a.intersection(b) devolve um conjunto apenas com valores comuns.',
      'Para cada elemento de a, consulte b.has para decidir se ele passa pelo filtro.',
      'retainAll modifica o primeiro conjunto. Copie-o antes se precisar preservá-lo.',
      'IntersectWith modifica o primeiro conjunto, mantendo os elementos comuns.',
    ),
    59:
      sample(
        'freq.get(c,0)',
        'freq[c] ?? 0',
        'freq.getOrDefault(c,0)',
        'freq.GetValueOrDefault(c)',
      ) + ' fornece a contagem anterior. Cada visita soma uma unidade.',
    60: sample(
      'Em from math import sqrt, o último nome é a função importada.',
      'Em import { f } from "./lib.js", as chaves indicam uma exportação nomeada.',
      'Para um método estático, use Classe.metodo(argumento).',
      'Para um método estático, use Classe.Metodo(argumento).',
      'O import nomeado permite verificar os tipos dos argumentos de metros.',
    ),
    61:
      bool +
      sample(
        '0 < x <= 5',
        'x > 0 && x <= 5',
        'x > 0 && x <= 5',
        'x > 0 && x <= 5',
      ) +
      ' exclui zero e inclui cinco.',
    62: sample(
      'raise ValueError sinaliza um argumento inválido.',
      'throw new RangeError(...) interrompe o caminho normal.',
      'throw new IllegalArgumentException(...) sinaliza um argumento inválido.',
      'throw new ArgumentException(...) sinaliza um argumento inválido.',
    ),
    63: sample(
      'except ValueError trata a falha da conversão int.',
      'Number.isNaN verifica se a conversão produziu NaN.',
      'catch pode capturar NumberFormatException após parseInt.',
      'TryParse devolve um bool e escreve o inteiro no parâmetro out.',
    ),
    64: sample(
      'A expressão 1 if n == 0 else ... interrompe a recursão em zero.',
      'Quando n === 0, o primeiro ramo do ternário fornece o neutro da multiplicação.',
      'O ternário devolve um int no caso base. Pense no produto vazio.',
      'Em um método com =>, o primeiro ramo do ternário trata o zero.',
    ),
    65: int + '47 % 10 isola o último dígito, 7.',
    66: sample(
      'enumerate fornece índice e valor. Use return ao encontrar o primeiro alvo.',
      'indexOf parte da posição zero e sinaliza ausência com -1.',
      'List.indexOf busca a primeira ocorrência por igualdade.',
      'Array.IndexOf recebe o vetor antes do alvo.',
    ),
    67: int + 'meio + 1 exclui o índice já comparado ao avançar à direita.',
    68:
      bool +
      'a[j] < a[menor] mantém o índice antigo se os valores forem iguais.',
    69: bool + 'x > chave desloca apenas um valor estritamente maior.',
    70: bool + 'a <= b escolhe o valor à esquerda quando há empate.',
    71: sample(
      'Dentro de class, self.n pertence à instância atual.',
      'Um campo n declarado em class sem static pertence a cada objeto.',
      'Um campo int sem static pertence a cada instância da classe.',
      'Uma propriedade sem static mantém um valor por instância.',
      'Um campo de instância em class pode receber o tipo number.',
    ),
    72: min + '(10, 14) mantém a energia no teto de 10.',
    73: sample(
      'Uma expressão geradora fornece um peso por vez a sum.',
      'Em reduce, o segundo argumento fornece o total inicial da mochila.',
      'O acessor peso() lê o componente do record de cada item.',
      'Em foreach, some a propriedade Peso de cada item ao total.',
    ),
    74: sample(
      'a.copy() cria outra lista. Os elementos internos ainda podem ser compartilhados.',
      'a.slice() sem argumentos cria outro array com os mesmos elementos.',
      'clone() em int[] cria outro vetor e copia os inteiros.',
      'ToArray() materializa um novo vetor com os elementos da coleção.',
    ),
    75: int + 'p[3] - p[1] cobre os índices 1 e 2 quando p[0] é zero.',
    76: sample(
      'lista.pop() retira o último elemento.',
      'Array.pop retira o último elemento inserido com push.',
      'Deque.pop remove o topo inserido com push.',
      'Stack<T>.Pop retira o topo da pilha.',
    ),
    77: sample(
      'Em collections.deque, popleft remove pela esquerda.',
      'Quando push insere no fim, shift atende quem está no início.',
      'Queue.poll retira a cabeça da fila e devolve null se ela estiver vazia.',
      'Em Queue<T>, Dequeue atende o primeiro da fila.',
    ),
    78: sample(
      'Em deque, appendleft acrescenta antes do primeiro elemento.',
      'unshift insere na posição zero e desloca os antigos elementos.',
      'Em Deque, addFirst insere na cabeça.',
      'LinkedList<T>.AddFirst cria um novo primeiro nó.',
    ),
    79: sample(
      'Em atual.prox, o ponto acessa a referência armazenada no objeto.',
      'A propriedade prox aponta para o próximo objeto da cadeia.',
      'O campo prox guarda uma referência a outro nó.',
      'A referência prox pode estar vazia no último nó.',
      'No tipo do nó, prox pode aceitar null para sinalizar o fim.',
    ),
    80: sample(
      'Guarde atual.prox em seguinte antes de sobrescrever o atributo.',
      'const seguinte preserva uma referência para o restante da lista.',
      'Guarde o nó seguinte antes de inverter o campo prox.',
      'Preserve a referência seguinte antes de alterar prox.',
    ),
    81: sample(
      'Confira se rapido e rapido.prox são diferentes de None antes do salto.',
      'Confira se rapido e rapido.prox existem antes de acessar o segundo elo.',
      'Cheque ambos os elos contra null antes de avançar duas vezes.',
      'Cheque a referência intermediária antes de acessar o segundo elo.',
    ),
    82:
      'A expressão 1 + ' +
      max +
      '(1, 3) conta o nó atual e o caminho mais longo.',
    83: sample(
      'Conclua a chamada recursiva da esquerda antes de print.',
      'A primeira chamada recursiva termina antes de console.log.',
      'Percorra o filho esquerdo antes de System.out.println.',
      'Percorra o filho esquerdo antes de Console.WriteLine.',
    ),
    84:
      bool + 'x < raiz identifica a subárvore esquerda para chaves distintas.',
    85: sample(
      'Com heapq, heappop remove e devolve o mínimo da lista organizada como heap.',
      'Considere uma classe MinHeap da aplicação. Seu método pop remove a raiz de menor prioridade numérica.',
      'Na PriorityQueue de inteiros em ordem natural, poll remove o menor valor.',
      'PriorityQueue<TElement,TPriority>.Dequeue retira o item de menor prioridade numérica.',
    ),
    86:
      'Para uma aresta sem direção, registre adj[u].' +
      add +
      '(v) e faça o mesmo com u e v invertidos.',
    87:
      int +
      'dist[u] + 1 conta o passo de u até o vizinho descoberto pela primeira vez.',
    88:
      bool +
      sample('not marcado', '!marcado', '!marcado', '!marcado') +
      ' permite iniciar uma busca apenas em um vértice novo.',
    89: sample(
      'grau[v] -= 1 retira a contribuição de uma aresta.',
      'grau[v]-- reduz em uma unidade a contagem de dependências.',
      'Em um vetor int[], grau[v]-- retira uma dependência.',
      'Em um vetor int[], grau[v]-- retira uma dependência.',
    ),
    90: min + '(8, 3 + 4) reduz o custo conhecido de 8 para 7.',
    91: sample(
      'Em pai[ra] = rb, a chave ra passa a apontar para a outra raiz.',
      'No array pai, use a raiz do segundo conjunto como novo valor da posição ra.',
      'Com raízes inteiras, pai[ra] guarda o índice da outra raiz.',
      'Atribua ao índice ra do vetor pai o representante do outro grupo.',
    ),
    92:
      int +
      '4 * 4 conta as 16 combinações de quatro linhas com quatro colunas.',
    93: int + '4 * 2 calcula a nova capacidade ao exceder quatro vagas.',
    94: int + '9 - 2 + 5 atualiza a soma para 12 ao trocar 2 por 5.',
    95: bool + 'inicio >= fim aceita dois intervalos que apenas se tocam.',
    96: sample(
      'O operador in aplicado a um dicionário verifica as chaves.',
      'Map.has testa presença mesmo quando o valor armazenado é zero.',
      'Map.containsKey testa a existência da chave antes de get.',
      'Dictionary.ContainsKey testa a presença da chave antes do acesso pelo índice.',
    ),
    97:
      int +
      'formas[2] + formas[1] separa as maneiras de chegar ao degrau 3 pelo tamanho do último passo.',
    98: sample(
      'Use pop sem índice para desfazer o último append.',
      'Um pop desfaz o último push após a busca recursiva.',
      'Na List, remove com o índice size() - 1 desfaz a última inclusão.',
      'Na List, RemoveAt com índice Count - 1 desfaz a última inclusão.',
    ),
    99: sample(
      'Cada objeto compatível oferece custo(n). A função pode delegar o cálculo sem verificar a classe.',
      'O objeto recebido fornece o método custo. A chamada preserva o receptor.',
      'A interface Transporte define custo, implementado por cada modalidade.',
      'A interface ITransporte garante que cada implementação ofereça Custo.',
      'A interface exige um método custo que recebe e retorna number.',
    ),
    100: sample(
      'Passe a função de prioridade ao argumento key de min. Ela será aplicada a cada rota.',
      'Em reduce, compare as duas rotas com a mesma função de prioridade.',
      'Comparator.comparingInt recebe a função que extrai um inteiro de cada rota.',
      'MinBy recebe o delegado Func<Rota,int> para extrair a prioridade.',
      'O parâmetro (r:Rota)=>number recebe uma rota e devolve sua prioridade.',
    ),
  }
  const hint = codeHints[level]
  if (!hint) throw new Error('Nível sem exemplo de sintaxe: ' + level)
  return hint
}
