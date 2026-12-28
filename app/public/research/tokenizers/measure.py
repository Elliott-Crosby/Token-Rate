"""Python 3.12. pip install tiktoken==0.12.0 tokenizers==0.22.1
Save samples.json alongside this script. Run python measure.py.
"""
import csv
import hashlib
import json
from decimal import Decimal
from pathlib import Path
from urllib.request import urlopen

import tiktoken
from tokenizers import Tokenizer

root = Path(__file__).resolve().parent


def tokenizer(repo, revision, checksum):
    url = f"https://huggingface.co/{repo}/resolve/{revision}/tokenizer.json"
    with urlopen(url, timeout=90) as response:
        data = response.read()
    if hashlib.sha256(data).hexdigest() != checksum:
        raise ValueError("Unexpected tokenizer revision")
    return Tokenizer.from_str(data.decode())


openai = tiktoken.encoding_for_model("gpt-4o-mini")
qwen = tokenizer("Qwen/Qwen3-32B", "9216db5781bf21249d130ec9da846c4624c16137",
                 "aeb13307a71acd8fe81861d94ad54ab689df773318809eed3cbe794b4492dae4")
deepseek = tokenizer("deepseek-ai/DeepSeek-V3.2", "a7e62ac04ecb2c0a54d736dc46601c5606cf10a6",
                     "cd050be35cae877f8f0aa847f45aa87e23835a56ca32b29b28545597852784e5")

# OpenRouter text input, USD per million, 2026-12-24. No chat formatting.
models = {
    "openai/gpt-4o-mini": ("0.15", lambda s: len(openai.encode_ordinary(s))),
    "qwen/qwen3-32b": ("0.08", lambda s: len(qwen.encode(s, add_special_tokens=False).ids)),
    "deepseek/deepseek-v3.2": ("0.26", lambda s: len(deepseek.encode(s, add_special_tokens=False).ids)),
}
samples = json.loads((root / "samples.json").read_text(encoding="utf-8"))
rows = []
for sample, text in samples.items():
    reference = len(openai.encode_ordinary(text))
    words = len(text.split())
    for model, (rate, count) in models.items():
        n = count(text)
        rows.append(dict(sample=sample, model=model, characters=len(text), words=words, tokens=n,
                         tokens_per_word=round(n / words, 4), characters_per_token=round(len(text) / n, 4),
                         relative_tokens=round(n / reference, 4), usd_per_million=rate,
                         input_usd=format(n * Decimal(rate) / 1000000, "f")))
with (root / "counts.csv").open("w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=rows[0].keys(), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
for model in models:
    print(model, sum(r["tokens"] for r in rows if r["model"] == model))
