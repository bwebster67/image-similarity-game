"""Separate owner-supplied rights records from release authorization."""

from .common import ImportFailure, validate_schema


def check_rights(rights: dict, release_profile: str = "local") -> None:
    validate_schema(rights, "import-rights-v1.schema.json")
    if release_profile not in {"local", "public"}:
        raise ImportFailure("Unknown release profile.")
    for name in ("images", "embedding", "mapping", "dimensionLabels", "derivedWeights"):
        artifact = rights[name]
        if artifact["status"] in {"unknown", "rejected"} or not artifact["allowLocalUse"] or not artifact["allowDerivatives"]:
            raise ImportFailure(f"{name}: local import/derivative permission is not established.")
        if release_profile == "public" and (artifact["status"] != "approved" or not artifact["allowRedistribution"]):
            raise ImportFailure(f"{name}: public redistribution is not approved.")
    if release_profile == "public" and not rights["ownerPublicReleaseApproved"]:
        raise ImportFailure("Owner public-release approval is required.")
