from transformers import AutoTokenizer, AutoModelForCausalLM

MODEL_NAME = "Ash357/khowar-qwen2.5-1.5b"

tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)

model = AutoModelForCausalLM.from_pretrained(
    MODEL_NAME,
    device_map="auto"
)

prompt = """
Translate this English sentence into natural Khowar:

He is a very good man.

Give only the Khowar translation.
"""

inputs = tokenizer(prompt, return_tensors="pt").to(model.device)

outputs = model.generate(
    **inputs,
    max_new_tokens=100,
    do_sample=False
)

result = tokenizer.decode(
    outputs[0],
    skip_special_tokens=True
)

print(result)