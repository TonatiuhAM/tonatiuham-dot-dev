// Registers every command with the registry — import this module once for its
// side effects, before calling execute()
import { cat } from "./core/cat";
import { cd } from "./core/cd";
import { clear } from "./core/clear";
import { echo } from "./core/echo";
import { grep } from "./core/grep";
import { help } from "./core/help";
import { ls } from "./core/ls";
import { whoami } from "./core/whoami";
import { cmatrix } from "./fun/cmatrix";
import { tetris } from "./fun/tetris";
import { register } from "./registry";

register(cat);
register(cd);
register(clear);
register(help);
register(ls);
register(whoami);
register(echo);
register(grep);
register(cmatrix);
register(tetris);
