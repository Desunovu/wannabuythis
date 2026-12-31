import ast
from pathlib import Path

import pytest

SRC_ROOT = Path(__file__).resolve().parents[1] / "src"


def _resolve_from_module(
    node: ast.ImportFrom, package_parts: tuple[str, ...]
) -> str | None:
    if node.level == 0:
        return node.module
    if node.level > len(package_parts):
        return None
    base_parts = list(package_parts[: len(package_parts) - (node.level - 1)])
    if node.module:
        base_parts.extend(node.module.split("."))
    return ".".join(base_parts)


def _imports(path: Path) -> list[str]:
    tree = ast.parse(path.read_text(encoding="utf-8"))
    package_parts = ("src", *path.relative_to(SRC_ROOT).parts[:-1])
    imported: list[str] = []
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            imported.extend(alias.name for alias in node.names)
        elif isinstance(node, ast.ImportFrom):
            module = _resolve_from_module(node, package_parts)
            if module is None:
                continue
            imported.append(module)
            imported.extend(
                f"{module}.{alias.name}" for alias in node.names if alias.name != "*"
            )
    return imported


def _within(module: str, prefix: str) -> bool:
    return module == prefix or module.startswith(f"{prefix}.")


def _module_boundary_violations() -> list[str]:
    violations: list[str] = []
    for path in sorted(SRC_ROOT.rglob("*.py")):
        relative = path.relative_to(SRC_ROOT)
        if relative.parts[0] != "modules":
            continue
        owner = relative.parts[1]
        for imported in _imports(path):
            if _within(imported, "src.modules") and not _within(
                imported, f"src.modules.{owner}"
            ):
                violations.append(f"{relative}: cross-module import {imported}")
            elif _within(imported, "src.infrastructure") or _within(
                imported, "src.cli"
            ):
                violations.append(f"{relative}: forbidden import {imported}")
    return violations


def _shared_boundary_violations() -> list[str]:
    violations: list[str] = []
    for path in sorted((SRC_ROOT / "shared").rglob("*.py")):
        relative = path.relative_to(SRC_ROOT)
        for imported in _imports(path):
            if (
                _within(imported, "src.modules")
                or _within(imported, "src.infrastructure")
                or _within(imported, "src.cli")
            ):
                violations.append(f"{relative}: forbidden import {imported}")
    return violations


def test_modules_do_not_import_other_modules_or_infrastructure():
    assert _module_boundary_violations() == []


@pytest.mark.skip(
    reason="Enable after TASK-36: shared UnitOfWork still references module ports"
)
def test_shared_does_not_import_modules_or_infrastructure():
    assert _shared_boundary_violations() == []
