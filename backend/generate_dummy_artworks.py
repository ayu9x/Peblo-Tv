import asyncio
import os
from PIL import Image, ImageDraw, ImageFont
from app.database import async_session_factory
from app.models import Artwork

def create_dummy_image(path: str, text: str, width: int, height: int):
    full_path = os.path.join("/app/storage", path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    
    # Create image
    img = Image.new('RGB', (width, height), color=(30, 30, 40))
    d = ImageDraw.Draw(img)
    
    # Try to write text roughly in the middle
    # Using default font since we might not have TTF fonts installed
    d.text((width/2 - 40, height/2), text, fill=(200, 200, 255))
    
    img.save(full_path, "JPEG")

async def main():
    print("Generating dummy JPG images for all artworks...")
    count = 0
    async with async_session_factory() as db:
        from sqlalchemy import select
        result = await db.execute(select(Artwork))
        artworks = result.scalars().all()
        
        for art in artworks:
            # Fallback dimensions if missing
            w = art.width or 600
            h = art.height or 900
            if art.artwork_type.value == 'banner':
                w, h = 1280, 720
            elif art.artwork_type.value == 'thumbnail':
                w, h = 640, 360
            
            # Ensure path ends with .jpg
            path = art.storage_path
            if not path.endswith('.jpg'):
                path = path + '.jpg'
                
            create_dummy_image(path, art.artwork_type.value.upper(), w, h)
            count += 1
            
    print(f"Successfully generated {count} dummy JPG files in /app/storage!")

if __name__ == "__main__":
    asyncio.run(main())
