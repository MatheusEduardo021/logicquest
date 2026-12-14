// Alternativas da mesma família evitam aceitar grafias inválidas por tentativa livre.
const groups = [
  ['+', '-', '*', '/', '%', '//'],
  ['*=', '+=', '-=', '='],
  ['--', '++', '**'],
  ['<', '>', '<=', '>=', '=='],
  ['===', '!==', '>=', '<='],
  ['and', 'or', 'not'],
  ['&&', '||', '!', '??'],
  ['True', 'False', 'None'],
  ['true', 'false', 'null'],
  ['1', '2', '0', '4', '-1'],
  ['print', 'input', 'len', 'range'],
  ['log', 'read', 'write'],
  ['println', 'nextLine', 'readLine'],
  ['WriteLine', 'ReadLine', 'Read'],
  ['int', 'float', 'str'],
  ['Number', 'String', 'Boolean'],
  ['parseInt', 'parseFloat', 'toString'],
  ['TryParse', 'Parse', 'ToString'],
  ['if', 'else', 'elif', 'while', 'for'],
  ['default', 'case', 'switch', '_'],
  ['break', 'continue', 'return'],
  ['def', 'class', 'import', 'function'],
  ['max', 'min', 'sum', 'floor'],
  ['Min', 'Max', 'Abs'],
  ['length', 'Length', 'size', 'Count'],
  ['append', 'appendleft', 'pop', 'popleft', 'copy'],
  ['shift', 'push', 'unshift', 'slice'],
  ['add', 'addFirst', 'remove', 'set', 'get', 'poll'],
  ['Add', 'AddFirst', 'RemoveAt', 'Pop', 'Dequeue'],
  ['lower', 'upper', 'split'],
  ['toLowerCase', 'toUpperCase', 'substring', 'split'],
  ['ToLowerInvariant', 'ToUpperInvariant', 'Split'],
  ['merge', 'getOrDefault', 'retainAll', 'containsKey'],
  ['GetValueOrDefault', 'ContainsKey', 'IntersectWith'],
  ['intersection', 'union', 'difference'],
  ['has', 'delete', 'clear'],
  ['raise', 'except', 'try'],
  ['throw', 'catch', 'try'],
  ['isNaN', 'isFinite', 'isInteger'],
  ['indexOf', 'lastIndexOf', 'includes'],
  ['IndexOf', 'LastIndexOf', 'FindAll'],
  ['clone', 'clear', 'sort'],
  ['ToArray', 'Reverse', 'Clear'],
  ['heappop', 'heappush', 'heapify'],
  ['in', 'is', 'not in'],
  ['i', 'j', 'linha', 'coluna'],
  ['prox', 'anterior', 'esq', 'dir'],
  ['rb', 'ra', 'pai'],
  ['y', 'x', 'z'],
  ['abatimento', 'preco', 'desconto'],
  ['peso', 'qtd', 'preco'],
  ['Peso', 'Quantidade', 'Preco'],
  ['metros', 'km', 'litros'],
  ['Metros', 'Km', 'Litros'],
  ['custo', 'criterio', 'tarifa'],
  ['Custo', 'Criterio', 'Tarifa'],
]
export function choices(token: string, language: string) {
  if (token === '??') return ['&&', '===', '??']
  if (token === '||') return ['&&', '||', '!']
  if (token === '&&') return ['&&', '||', '!']
  if (['+', '-', '*', '/', '%'].includes(token) && language !== 'python')
    return ['+', '-', '*', '/', '%']
  if (token === 'split' && language !== 'python')
    return ['slice', 'split', 'join']
  if (token === 'pop' && language !== 'python') return ['push', 'pop', 'peek']
  if (token === 'get' && language !== 'java') return ['set', 'get', 'remove']
  if (token === 'int' && language !== 'python') return ['void', 'int', 'bool']
  if (token === 'while' || token === 'if' || token === 'else')
    return language === 'python'
      ? ['if', 'else', 'elif', 'while']
      : ['if', 'else', 'while', 'for']
  if (token === 'indexOf' && language === 'java')
    return ['size', 'indexOf', 'contains']
  if (token === 'in') return ['in', 'is', 'not in']
  const group = groups.find((items) => items.includes(token))
  if (!group) throw new Error('Lacuna sem alternativas cadastradas')
  return group
}
