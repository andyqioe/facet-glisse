// Writes the types of the library into one file: those of Glisse, and those of the room.
import { readFileSync, writeFileSync } from "node:fs";
import ts from "typescript";

const ROOM_FILES = ["src/scene.ts", "src/room.tsx"];
const PUBLIC_NAMES = ["Lamp", "LAMPS", "RoomProps", "Room"];

export function write_types(target) {
  const glisse_types = readFileSync("node_modules/glisse/dist/index.d.ts", "utf8").trim();
  writeFileSync(target, `${[glisse_types, ..._list_declarations()].join("\n")}\n`);
}

/** The declarations of the room use only the names that the types of Glisse import from React. */
function _list_declarations() {
  const { config } = ts.readConfigFile("tsconfig.json", ts.sys.readFile);
  const { options } = ts.parseJsonConfigFileContent(config, ts.sys, ".");
  const program = ts.createProgram(ROOM_FILES, { ...options, noEmit: false, declaration: true, emitDeclarationOnly: true });
  const statements = [];
  const collect = (name, text) => statements.push(...ts.createSourceFile(name, text, ts.ScriptTarget.ESNext, true).statements);
  for (const file of ROOM_FILES) program.emit(program.getSourceFile(file), collect);
  return statements.filter(_is_public).map((statement) => statement.getFullText().trim());
}

function _is_public(statement) {
  const name = statement.name ?? statement.declarationList?.declarations[0].name;
  return PUBLIC_NAMES.includes(name?.getText());
}
