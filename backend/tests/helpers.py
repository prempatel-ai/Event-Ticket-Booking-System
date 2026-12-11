"""Shared SQL query inspection helpers for database and service tests."""


def table_queries(ctx, table: str) -> list[str]:
    """Return SQL statements in CaptureQueriesContext touching `table`, excluding savepoints."""
    return [
        entry["sql"]
        for entry in ctx.captured_queries
        if table in entry["sql"] and "SAVEPOINT" not in entry["sql"].upper()
    ]
