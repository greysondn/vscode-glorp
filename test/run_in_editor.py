"""
Run the extension's tests inside VS Code or VSCodium.

The editor is started with its own empty settings and extensions, so nothing
of yours is touched. A window shows for a few seconds.

    python test/run_in_editor.py --editor PATH/TO/Code.exe \
        --server PATH/TO/glorp-language-server

With --glorp, the grammar is also compared with glorp's lexer, over every
.glorp file of that repository and each text in its tests that glorp takes.
That needs glorp's dependencies installed for the Python running this.
"""

import argparse
import ast
import json
import os
import pathlib
import subprocess
import sys
import tempfile
import textwrap

ROOT:pathlib.Path = pathlib.Path(__file__).resolve().parent.parent
"""
The repository's folder.
"""

COMPARED:tuple[str, ...] = ("IDENTIFIER", "NUMBER", "DECIMAL", "STRING", "DOC")
"""
Glorp's kinds of token that the grammar has to start where glorp does.
"""

PATIENCE:int = 1800
"""
How many seconds the editor may take, which the comparison is most of.
"""


def glorp_takes(source:str) -> bool:
    """
    Say whether glorp's own lexer and parser accept a text.

    Args:
        source: the text

    Returns:
        whether they do
    """
    from glorp import lexparse

    ret:bool = True

    # Refusing is by raising, and the class of it varies.
    try:
        lexparse.Parser().parse(
            lexparse.Lexer().tokenize(source),
            main_isa="65816",
        )
    except Exception:
        ret = False

    return ret


def sources(glorp:pathlib.Path) -> list[str]:
    """
    Gather glorp text to compare over.

    Args:
        glorp: the glorp repository

    Returns:
        its .glorp files and the accepted texts written in its tests
    """
    ret:list[str] = []

    for folder in ("examples", "src"):
        for path in sorted((glorp / folder).rglob("*.glorp")):
            text:str = path.read_text(encoding="utf-8")
            ret.append(text.replace("\r\n", "\n"))

    for path in sorted((glorp / "tests").rglob("*.py")):
        tree = ast.parse(path.read_text(encoding="utf-8"))

        for node in ast.walk(tree):
            if (
                (isinstance(node, ast.Constant)) and
                (isinstance(node.value, str)) and
                ("\n" in node.value)
            ):
                source = textwrap.dedent(node.value).replace("\r\n", "\n")

                if (glorp_takes(source)):
                    ret.append(source)

    return ret


def fault(source:str, tokens:list[dict]) -> str:
    """
    Say what is wrong with how the editor colored a text glorp takes.

    Args:
        source: the text, with LF line endings
        tokens: the editor's tokens, in order, each with "c" and "t"

    Returns:
        what is wrong, or an empty string
    """
    from glorp import lexparse

    ret:str = ""
    found:dict[int, tuple[str, str]] = {}
    position:int = 0
    line_starts:list[int] = [0]

    # The editor gives texts and no positions, so find each in turn.
    for token in tokens:
        position = source.index(token["c"], position)
        found[position] = (token["c"], token["t"])
        position += len(token["c"])

        if (("invalid" in token["t"]) and (ret == "")):
            ret = f"marks {token['c']!r} as invalid"

    for line in source.split("\n"):
        line_starts.append(line_starts[-1] + len(line) + 1)

    for wanted in lexparse.Lexer().tokenize(source):
        if ((ret == "") and (wanted.type.name in COMPARED)):
            position = line_starts[wanted.line - 1] + wanted.column - 1
            text, scopes = found.get(position, ("", ""))

            # A doc comment is several tokens here, so only its start counts.
            if (wanted.type.name == "DOC"):
                good:bool = "comment" in scopes
            else:
                good = text == wanted.value

            if (not good):
                ret = f"does not have {wanted.value!r} on line {wanted.line}"

    return ret


def run(options:argparse.Namespace, work:pathlib.Path) -> int:
    """
    Start the editor on the tests, then compare if asked.

    Args:
        options: the command line
        work: an empty folder for everything the run writes

    Returns:
        0 when all passed, else 1
    """
    environment:dict[str, str] = dict(os.environ)
    texts:list[str] = []

    # Set by programs built as the editor is, and it stops the editor opening.
    environment.pop("ELECTRON_RUN_AS_NODE", None)
    environment["GLORP_WORK"] = str(work)

    if (options.glorp is not None):
        sys.path.insert(0, str(options.glorp / "src"))
        texts = sources(options.glorp)
        folder:pathlib.Path = work / "dump"
        folder.mkdir()

        for number, text in enumerate(texts):
            (folder / f"{number}.glorp").write_text(
                text,
                encoding="utf-8",
                newline="\n",
            )

        environment["GLORP_DUMP"] = str(folder)

    user:pathlib.Path = work / "user" / "User"
    user.mkdir(parents=True)
    (user / "settings.json").write_text(
        json.dumps({"glorp.languageServer.command": str(options.server)}),
        encoding="utf-8",
    )

    done = subprocess.run(
        [
            str(options.editor),
            f"--user-data-dir={work / 'user'}",
            f"--extensions-dir={work / 'extensions'}",
            f"--extensionDevelopmentPath={options.extension}",
            f"--extensionTestsPath={ROOT / 'test' / 'in_editor.js'}",
            "--disable-workspace-trust",
            "--skip-welcome",
            "--skip-release-notes",
            str(work),
        ],
        env=environment,
        capture_output=True,
        timeout=PATIENCE,
    )
    ret:int = int(done.returncode != 0)
    results:pathlib.Path = work / "results.txt"

    if (results.exists()):
        print(results.read_text(encoding="utf-8"), end="")
    else:
        print(done.stderr.decode("utf-8", "replace")[-3000:])
        ret = 1

    if ((ret == 0) and (options.glorp is not None)):
        dumped:dict = json.loads(
            (work / "tokens.json").read_text(encoding="utf-8")
        )
        failures:int = 0

        for number, text in enumerate(texts):
            found:str = fault(text, dumped[f"{number}.glorp"])

            if (found != ""):
                print(f"text {number}: {found}\n{text[:300]}")
                failures += 1

        print(f"{len(texts)} texts compared: {failures} read wrongly")
        ret = int(failures > 0)

    return ret


def main() -> int:
    """
    Read the command line and run.

    Returns:
        0 when all passed, else 1
    """
    arguments = argparse.ArgumentParser(description=__doc__)
    arguments.add_argument("--editor", type=pathlib.Path, required=True)
    arguments.add_argument("--server", type=pathlib.Path, required=True)
    arguments.add_argument("--extension", type=pathlib.Path, default=ROOT)
    arguments.add_argument("--glorp", type=pathlib.Path)
    options = arguments.parse_args()

    # The editor holds its folder for a moment after it is gone.
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as work:
        ret:int = run(options, pathlib.Path(work))

    return ret


# main guard
if (__name__ == "__main__"):
    sys.exit(main())
