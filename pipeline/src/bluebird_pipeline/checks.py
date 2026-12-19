"""Checks that need the plugin registries (beyond pure configuration checks)."""

from __future__ import annotations

from pydantic import ValidationError

from .bronze.base import EXTRACTORS
from .config import Config
from .gold.base import AGGREGATORS
from .registry import RegistryError, load_plugins
from .silver.base import TRANSFORMERS


def errors_in_params(errors: list[str], kpi_id: str) -> bool:
    """Whether ``errors`` already hold a params error of ``kpi_id``."""
    return any(e.startswith(f"KPI '{kpi_id}' params:") for e in errors)


def plugin_errors(config: Config) -> list[str]:
    """Return every reference from the configuration to a missing or misconfigured plugin."""
    load_plugins()
    errors: list[str] = []
    # Silver datasets each kind of KPI can read: live KPIs read the datasets of the
    # day (daily sources), season KPIs the season archive (season sources).
    datasets: dict[str, set[str]] = {"live": set(), "season": set()}

    for source in config.sources:
        try:
            EXTRACTORS.get(source.extractor).Params.model_validate(source.params)
        except RegistryError as exc:
            errors.append(f"source '{source.id}': {exc}")
        except ValidationError as exc:
            errors.append(f"source '{source.id}' params: {exc}")
        try:
            transformer = TRANSFORMERS.get(source.transformer)
        except RegistryError as exc:
            errors.append(f"source '{source.id}': {exc}")
            continue
        if source.schedule == "reference" and transformer.reference_suffix is None:
            errors.append(
                f"source '{source.id}' has schedule 'reference' but transformer "
                f"'{source.transformer}' does not produce reference files"
            )
        if source.enabled and source.schedule == "daily":
            datasets["live"].update(transformer.datasets())
        if source.enabled and source.schedule == "season":
            datasets["season"].add(transformer.dataset)

    for kpi in config.kpis:
        try:
            aggregator = AGGREGATORS.get(kpi.aggregator)
        except RegistryError as exc:
            errors.append(f"KPI '{kpi.id}': {exc}")
            continue
        try:
            aggregator.Params.model_validate(kpi.params)
        except ValidationError as exc:
            errors.append(f"KPI '{kpi.id}' params: {exc}")
        if aggregator.kind != kpi.kind:
            errors.append(
                f"KPI '{kpi.id}' has kind {kpi.kind} but aggregator '{kpi.aggregator}' "
                f"computes {aggregator.kind} KPIs"
            )
            continue
        if kpi.enabled and kpi.kind == "live" and not errors_in_params(errors, kpi.id):
            errors.extend(
                f"KPI '{kpi.id}': {error}" for error in aggregator(kpi).config_errors(config)
            )
        if kpi.enabled:
            schedule = "daily" if kpi.kind == "live" else "season"
            for dataset in aggregator.required_datasets:
                if dataset not in datasets[kpi.kind]:
                    errors.append(
                        f"KPI '{kpi.id}' needs silver dataset '{dataset}', "
                        f"which no enabled {schedule} source produces"
                    )
    return errors
