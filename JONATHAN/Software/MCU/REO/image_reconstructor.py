import base64
from PIL import Image
import serial
import time
import os

def decode_base64_to_image(encoded_string, width=128, height=64, frame_number=0):
    from math import ceil
    required_bytes = width * height // 8  # SSD1306-style: 8 vertical pixels per byte

    try:
        raw_data = base64.b64decode(encoded_string)
    except base64.binascii.Error:
        print("⚠️ Invalid base64 — skipping frame.")
        return

    if len(raw_data) < required_bytes:
        print(f"⚠️ Expected at least {required_bytes} bytes, got {len(raw_data)} — skipping.")
        return

    # Slice off only what we need
    raw_data = raw_data[:required_bytes]

    # Create image
    img = Image.new('1', (width, height))  # 1-bit pixels
    pixels = img.load()

    pages = height // 8  # vertical pages
    for page in range(pages):
        for x in range(width):
            byte = raw_data[page * width + x]
            for bit in range(8):
                y = page * 8 + bit
                pixels[x, y] = (byte >> bit) & 0x01

    # === Optional: Unshift 16-wide blocks shifted right by 5 pixels ===
    unshifted_img = Image.new('1', (width, height))
    u_pixels = unshifted_img.load()

    for y in range(height):
        for block in range(width // 16):
            for i in range(16):
                src_x = (i + 5) % 16 + block * 16
                dst_x = block * 16 + i
                u_pixels[dst_x, y] = pixels[src_x, y]

    # Flip horizontally
    final_img = unshifted_img.transpose(Image.FLIP_LEFT_RIGHT)

    filename = f"frame_{frame_number:04}.png"
    final_img.save(filename)
    print(f"✅ Saved image: {filename}")



def read_from_serial(port="COM6", baud=115200, width=128, height=64):
    ser = serial.Serial(port, baudrate=baud, timeout=2)
    print(f"🔌 Listening on {port} at {baud} baud...")

    frame_count = 0
    try:
        while True:
            line = ser.readline().decode(errors='ignore').strip()
            if not line:
                continue
            print(f"📥 Frame {frame_count}: {line[:60]}...")
            decode_base64_to_image(line, width, height, frame_count)
            frame_count += 1
    except KeyboardInterrupt:
        print("🛑 Stopped.")
    finally:
        ser.close()



# Start listening on COM5 automatically
read_from_serial("COM5", 115200, width=128, height=64)
