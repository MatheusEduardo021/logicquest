import type { LanguageId } from '../../application/execution'

export const templates: Record<LanguageId, string> = {
  python: `def resolver(entrada):
    # Substitua pelo resultado da missão
    return ""

print(resolver(input()))`,
  javascript: `function resolver(entrada) {
  // Substitua pelo resultado da missão
  return "";
}

const linha = require("fs").readFileSync(0, "utf8").split(/\\r?\\n/)[0];
console.log(resolver(linha));`,
  typescript: `declare function require(name: string): { readFileSync(fd: number, encoding: string): string };

function resolver(entrada: string): string {
  // Substitua pelo resultado da missão
  return "";
}

const linha = require("fs").readFileSync(0, "utf8").split(/\\r?\\n/)[0];
console.log(resolver(linha));`,
  java: `import java.util.*;

class Main {
  static String resolver(String entrada) {
    // Substitua pelo resultado da missão
    return "";
  }

  public static void main(String[] args) {
    Scanner leitor = new Scanner(System.in);
    System.out.println(resolver(leitor.nextLine()));
  }
}`,
  csharp: `using System;
using System.Linq;
using System.Collections.Generic;

class Program {
  static string Resolver(string entrada) {
    // Substitua pelo resultado da missão
    return "";
  }

  static void Main() {
    Console.WriteLine(Resolver(Console.ReadLine()));
  }
}`,
}
