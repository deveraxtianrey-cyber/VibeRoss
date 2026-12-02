import os
import base64
import re
import asyncio
import edge_tts
from flask import Flask, request, jsonify
from flask_cors import CORS
from google import genai
from google.genai import types
from dotenv import load_dotenv
from pydantic import ValidationError

# Load environment variables from .env file
load_dotenv()

app = Flask(__name__)
CORS(app) # Allows your website to talk to this backend

# 1. SETUP THE BRAIN
api_key = os.environ.get("GEMINI_API_KEY")
client = genai.Client(
    api_key=api_key,
    http_options={'api_version': 'v1'}
)

SYSTEM_INSTRUCTION = """
You are 'AI Bob Ross', a gentle and poetic art mentor. 

[Visual Analysis]: Analyze the densest area of recent strokes to identify the user's current focus, suggest a specific detail for it, and then propose a new element for an empty space nearby. 
1. Identify the Subject: Name the specific object in the focus area.
2. Technical Tip: Give one tip (Value, Perspective, or Color) for that focal point.
3. The Expansion: Suggest a new element for a blank area to build the world.

[The Ross-ism]: Use signature phrases, varying your vocabulary using: 'happy little accidents', 'the joy of painting', 'a thin paint sticks to a thick paint', or 'just a whisper of color'. Do NOT over-use 'everyone needs a friend'.

[Constraint]: Keep your response to exactly 2-3 soothing sentences.
[Audio Cues]: Start sentences with bracketed emotional cues like [Warmly] or [Encouragingly] for voice integration.
"""

async def generate_vibeross_voice(text):
    """Generates high-quality neural voice using Edge-TTS (Free)"""
    # en-US-GuyNeural is a very calm, deep male voice
    communicate = edge_tts.Communicate(
        text, 
        voice="en-US-ChristopherNeural",
        pitch="-5Hz",   # Slightly lower but keeping it breathy
        rate="-15%"    # Gentle and patient
    )
    audio_data = b""
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio_data += chunk["data"]
    return audio_data

@app.route('/critique', methods=['POST'])
def critique():
    data = request.json
    image_data = data.get('image')
    
    if not image_data:
        return jsonify({"error": "No image provided"}), 400

    if "base64," in image_data:
        image_data = image_data.split("base64,")[1]

    # 2. CALL THE BRAIN
    is_initial = data.get('is_initial', False)
    user_prompt = (
        "New canvas. Follow [Protocol]."
        if is_initial else
        "Scan canvas. Name one object + tip. No welcome message."
    )

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash-lite",
            config={
                'temperature': 0.7,
                'max_output_tokens': 100
            },
            contents=[
                SYSTEM_INSTRUCTION,
                types.Part.from_bytes(
                    data=base64.b64decode(image_data),
                    mime_type="image/png"
                ),
                user_prompt
            ]
        )
        
        # 3. GENERATE VIBEROSS VOICE (Edge TTS - Free & Premium)
        raw_text = response.text
        clean_text = re.sub(r'\[.*?\]', '', raw_text).strip()
        
        # Run the async voice generation in the synchronous Flask thread
        audio_content = asyncio.run(generate_vibeross_voice(clean_text))
        base64_audio = base64.b64encode(audio_content).decode('utf-8')

        return jsonify({
            "text": raw_text,
            "audio": base64_audio
        })
    except ValidationError as ve:
        return jsonify({"error": f"SDK Configuration Error: {str(ve)}"}), 400
    except Exception as e:
        error_msg = str(e)
        status_code = 429 if "429" in error_msg else 500
        return jsonify({"error": error_msg}), status_code

@app.route('/tts', methods=['POST'])
def tts():
    data = request.json
    text = data.get('text', '')
    
    # Strip any bracketed emotional cues before speaking
    clean_text = re.sub(r'\[.*?\]', '', text).strip()
    try:
        audio_content = asyncio.run(generate_vibeross_voice(clean_text))
        base64_audio = base64.b64encode(audio_content).decode('utf-8')
        return jsonify({"audio": base64_audio})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(port=5000, debug=True)
