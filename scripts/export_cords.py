
#!/usr/bin/env python3
"""Exporta las cuerdas registradas para el visor de quipus."""

import argparse
from contextlib import closing
import json
from pathlib import Path
import sqlite3


ROOT = Path(__file__).resolve().parents[1]


def has_reconstruction_fields(connection):
    quipu_columns = {
        row["name"]
        for row in connection.execute("PRAGMA table_info(quipu)")
    }

    cord_columns = {
        row["name"]
        for row in connection.execute("PRAGMA table_info(cord)")
    }

    return "okr_ids" in quipu_columns and {
        "record_index",
        "parent_cord_id",
        "okr_level",
        "okr_classification",
        "okr_group_id",
        "group_spacing_cm",
    }.issubset(cord_columns)


def read_reconstructions(connection):
    records = {}

    rows = connection.execute("""
        SELECT DISTINCT
            q.quipu_id,
            c.record_index,
            kh.value AS kh_id
        FROM quipu AS q
        JOIN json_each(q.okr_ids) AS kh
        JOIN cord AS c
            ON c.quipu_id = q.quipu_id
            AND c.record_index = CAST(kh.key AS INTEGER) + 1
        WHERE ABS(c.okr_level) = 1
            AND kh.value IS NOT NULL
        ORDER BY q.quipu_id, c.record_index
    """)

    for row in rows:
        records.setdefault(row["quipu_id"], []).append({
            "khId": row["kh_id"],
            "recordIndex": row["record_index"],
        })

    return records


def read_quipus(database):
    uri = database.expanduser().resolve().as_uri() + "?mode=ro"

    with closing(sqlite3.connect(uri, uri=True)) as connection:
        connection.row_factory = sqlite3.Row
        connection.execute("BEGIN")

        supports_reconstruction = has_reconstruction_fields(connection)

        cord_columns = {
            row["name"]
            for row in connection.execute("PRAGMA table_info(cord)")
        }

        status_fields = "".join(
            f", {field}"
            for field in ("color_status", "value_status")
            if field in cord_columns
        )

        structure_fields = (
            ", record_index, parent_cord_id, okr_level, "
            "okr_classification, okr_group_id, group_spacing_cm"
            if supports_reconstruction
            else ""
        )

        quipus = {
            row["quipu_id"]: []
            for row in connection.execute(
                "SELECT quipu_id FROM quipu"
            )
        }

        query = f"""
            SELECT
                quipu_id,
                cord_id,
                recorded_order,
                total_value,
                color_pattern{structure_fields}{status_fields}
            FROM cord
            ORDER BY
                quipu_id,
                recorded_order NULLS LAST,
                cord_id
        """

        for row in connection.execute(query):
            cord = dict(row)
            quipus.setdefault(cord.pop("quipu_id"), []).append(cord)

        return {
            "quipus": dict(sorted(quipus.items())),
            "reconstructions": (
                read_reconstructions(connection)
                if supports_reconstruction
                else {}
            ),
        }


def main():
    parser = argparse.ArgumentParser(description=__doc__)

    parser.add_argument(
        "--db",
        type=Path,
        default=ROOT / "data" / "quipus.sqlite",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=ROOT / "public" / "quipus.json",
        help="Destino (el backend lee plataforma/datos/quipus_medium.json)",
    )

    args = parser.parse_args()

    try:
        quipus = read_quipus(args.db)

        output = args.out
        output.parent.mkdir(exist_ok=True)

        output.write_text(
            json.dumps(
                quipus,
                ensure_ascii=False,
                separators=(",", ":"),
            ) + "\n",
            encoding="utf-8",
        )

        print(f"Exportación completada: {output}")

    except (OSError, sqlite3.Error) as error:
        parser.exit(
            1,
            f"No se pudieron exportar las cuerdas: {error}\n",
        )


if __name__ == "__main__":
    main()
