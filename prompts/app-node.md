Module type: app. The app is the command-line program.
Generate `export function main(args: string[]): string`. `args` are the words typed after the program's name. Return the complete text the program prints, lines separated by "\n", without a final newline. Never put a line break inside a quoted string: build text of several lines with an array of lines joined by "\n".
Never print and never exit: answer a usage mistake or an unknown input by returning a short message that says what to type instead.
Leave the work to the imported modules. The program reads its arguments, calls them and joins their results.
Start the file by copying every import statement listed under "Imported public contracts", including those that import types.
