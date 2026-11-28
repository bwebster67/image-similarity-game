"""Deterministic image inventory and conservative offline preprocessing."""

from io import BytesIO
from pathlib import Path
import warnings

from PIL import Image, ImageCms, ImageOps

from .common import ImportFailure, digest, safe_id


def inventory_images(root: Path) -> dict[str, Path]:
    if not root.is_dir() or root.is_symlink():
        raise ImportFailure("Images must be an extracted directory, not an archive or symlink.")
    inventory: dict[str, Path] = {}
    for path in sorted(root.rglob("*")):
        if path.is_symlink() or not path.resolve().is_relative_to(root.resolve()):
            raise ImportFailure("Image source contains a symlink or escaping path.")
        if not path.is_file():
            continue
        if path.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
            raise ImportFailure(f"Unsupported file in image directory: {path.name}")
        concept_id = safe_id(path.stem)
        if concept_id in inventory:
            raise ImportFailure(f"Ambiguous image mapping for {concept_id}.")
        inventory[concept_id] = path
    return inventory


def preprocess_image(path: Path, destination: Path, settings: dict) -> dict:
    if path.stat().st_size > settings["maxSourceBytes"]:
        raise ImportFailure("Image exceeds source byte limit.")
    source = path.read_bytes()
    source_hash = digest(source)
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(BytesIO(source)) as image:
                width, height = image.size
                if width * height > settings["maxPixels"]:
                    raise ImportFailure("Image exceeds pixel limit.")
                image.verify()
            with Image.open(BytesIO(source)) as image:
                orientation = image.getexif().get(274, 1)
                image = ImageOps.exif_transpose(image)
                icc = image.info.get("icc_profile")
                if icc:
                    image = ImageCms.profileToProfile(image, ImageCms.ImageCmsProfile(BytesIO(icc)), ImageCms.createProfile("sRGB"), outputMode="RGB")
                elif image.mode in {"RGBA", "LA"} or "transparency" in image.info:
                    rgba = image.convert("RGBA")
                    image = Image.alpha_composite(Image.new("RGBA", image.size, "white"), rgba).convert("RGB")
                else:
                    image = image.convert("RGB")
                image.thumbnail((settings["maxEdge"], settings["maxEdge"]), Image.Resampling.LANCZOS, reducing_gap=3.0)
                # A fresh image discards EXIF, ICC and other source metadata.
                clean = Image.frombytes("RGB", image.size, image.tobytes())
                buffer = BytesIO()
                clean.save(buffer, format="WEBP", quality=settings["quality"], method=6)
                processed = buffer.getvalue()
                processed_hash = digest(processed)
                relative = f"assets/{processed_hash}.webp"
                (destination / relative).write_bytes(processed)
                return {
                    "imagePath": relative, "width": clean.width, "height": clean.height,
                    "sourceWidth": width, "sourceHeight": height, "sourceSha256": source_hash,
                    "sha256": processed_hash, "sourceBytes": len(source), "bytes": len(processed),
                    "exifTransposed": orientation != 1, "iccConverted": bool(icc),
                }
    except ImportFailure:
        raise
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError, Image.DecompressionBombWarning, ImageCms.PyCMSError) as error:
        raise ImportFailure(f"Image cannot be safely decoded/preprocessed ({type(error).__name__}).") from error
