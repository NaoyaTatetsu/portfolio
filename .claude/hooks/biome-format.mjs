// Claude が編集したファイルだけを Biome で整形する(PostToolUse フック)。
// 対象外のファイルは biome.json の設定に従って Biome が無視する。
// lint の自動修正(import の削除など)は編集の途中で走ると邪魔なので、整形だけにしている。
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const biome = join(root, "node_modules/.bin/biome");
const file = JSON.parse(readFileSync(0, "utf8")).tool_input?.file_path;

// リポジトリの外のファイルと、pnpm install 前は何もしない
if (!file?.startsWith(root + sep) || !existsSync(biome)) process.exit(0);

const result = spawnSync(
  biome,
  ["format", "--write", "--no-errors-on-unmatched", file],
  { cwd: root, encoding: "utf8" },
);

// 構文エラーなどで整形できなければ、終了コード 2 で内容を Claude に伝える
if (result.status !== 0) {
  console.error(result.stderr || result.error?.message);
  process.exit(2);
}
