"""
Quick script to fix knowledge base path
Run this if you get "Knowledge base not found" error
"""

import os
import sys

print("=" * 60)
print("Path Fixer - Finding dairy-advisory-system folder")
print("=" * 60)
print()

# Get current directory
current_dir = os.path.dirname(os.path.abspath(__file__))
print(f"Current directory: {current_dir}")
print()

# Try different possible paths
paths_to_try = [
    # Path 1: Go up two levels
    os.path.join(os.path.dirname(os.path.dirname(current_dir)), 'dairy-advisory-system'),
    # Path 2: Go up one level
    os.path.join(os.path.dirname(current_dir), 'dairy-advisory-system'),
    # Path 3: Same level as backend
    os.path.join(current_dir, '..', 'dairy-advisory-system'),
    # Path 4: Absolute path based on your structure
    r'D:\find\new data\dairy-advisory-system',
]

print("Trying different paths:")
print()

found_path = None
for i, path in enumerate(paths_to_try, 1):
    abs_path = os.path.abspath(path)
    exists = os.path.exists(abs_path)
    print(f"{i}. {abs_path}")
    print(f"   {'✓ FOUND!' if exists else '✗ Not found'}")
    if exists and not found_path:
        found_path = abs_path
    print()

if found_path:
    print("=" * 60)
    print("SUCCESS!")
    print("=" * 60)
    print()
    print(f"Knowledge base found at:")
    print(f"{found_path}")
    print()
    
    # Check for key files
    metadata = os.path.join(found_path, 'metadata.json')
    english = os.path.join(found_path, 'english')
    
    if os.path.exists(metadata):
        print("✓ metadata.json found")
    if os.path.exists(english):
        files = os.listdir(english)
        print(f"✓ English folder found with {len(files)} files")
    
    print()
    print("The app.py has been updated to find this path automatically.")
    print("You can now run: python app.py")
    
else:
    print("=" * 60)
    print("NOT FOUND!")
    print("=" * 60)
    print()
    print("The dairy-advisory-system folder was not found.")
    print()
    print("Please ensure the folder structure is:")
    print()
    print("D:\\find\\new data\\")
    print("├── dairy-advisory-system\\")
    print("│   ├── metadata.json")
    print("│   ├── english\\")
    print("│   ├── hindi\\")
    print("│   └── gujarati\\")
    print("└── dairy-chatbot-project\\")
    print("    └── backend\\")
    print("        └── app.py")
    print()
    sys.exit(1)

print()
print("=" * 60)
