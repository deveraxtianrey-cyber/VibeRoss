import os
from google import genai
from dotenv import load_dotenv

load_dotenv()

api_key = os.environ.get("GEMINI_API_KEY")
client = genai.Client(
    api_key=api_key,
    http_options={'api_version': 'v1'}
)

print("Listing models for API version v1:")
for model in client.models.list():
    # Print the model object attributes to see what's available
    print(model)
