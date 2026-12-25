// Reads the props of the parts from the types. Thus the tables of the showcase are always correct.
import ts from "typescript";

const OWN_FILES = /(glisse\/dist\/index\.d\.ts|facet\/src\/\w+\.tsx?)$/;

/** Gives a list of props for each name in `names`. Props that all HTML elements have are not in the list. */
export function read_props(names) {
  const program = ts.createProgram(["src/index.ts"], _read_options());
  const checker = program.getTypeChecker();
  const library = checker.getSymbolAtLocation(program.getSourceFile("src/index.ts"));
  const types = new Map(checker.getExportsOfModule(library).map((symbol) => [symbol.name, symbol]));
  return Object.fromEntries(names.map((name) => [name, _list_props(checker, types.get(`${name}Props`))]));
}

function _read_options() {
  const { config } = ts.readConfigFile("tsconfig.json", ts.sys.readFile);
  return ts.parseJsonConfigFileContent(config, ts.sys, ".").options;
}

function _list_props(checker, symbol) {
  if (!symbol) return [];
  const type = checker.getDeclaredTypeOfSymbol(_follow_alias(checker, symbol));
  const members = type.isUnion() ? type.types.flatMap((member) => checker.getPropertiesOfType(member)) : checker.getPropertiesOfType(type);
  const unique_members = new Map(members.map((member) => [member.name, member]));
  return [...unique_members.values()].filter(_is_own).map((member) => _describe_prop(checker, member));
}

function _follow_alias(checker, symbol) {
  return symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
}

function _is_own(member) {
  return member.declarations?.some((declaration) => OWN_FILES.test(declaration.getSourceFile().fileName)) ?? false;
}

function _describe_prop(checker, member) {
  const [declaration] = member.declarations;
  return {
    name: member.name,
    type: (declaration.type?.getText() ?? "").replace(/\s+/g, " "),
    is_required: !(member.flags & ts.SymbolFlags.Optional),
    text: ts.displayPartsToString(member.getDocumentationComment(checker)).replace(/\s+/g, " "),
  };
}
