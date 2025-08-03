#!/usr/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DATA_DIR="$SCRIPT_DIR/_data"

# Prepare isolated environment
export USERPROFILE="$DATA_DIR/UserProfile"
export HOME="$DATA_DIR/UserProfile"
export APPDATA="$DATA_DIR/UserProfile/AppData/Roaming"
export LOCALAPPDATA="$DATA_DIR/UserProfile/AppData/Local"
export TEMP="$DATA_DIR/Temp"
export TMP="$DATA_DIR/Temp"

# Extend PATH (e.g., if there are custom bins)
export PATH="$SCRIPT_DIR/tools/Git/bin:$SCRIPT_DIR/tools/Node:$PATH"

corepack enable && corepack install -g pnpm yarn npm

# Create directories if they don't exist
mkdir -p "$USERPROFILE" "$APPDATA" "$LOCALAPPDATA" "$TEMP"

# Define menu items with their commands
declare -A menu_items=(
    ["1"]="Git Bash (in isolated environment)|$SCRIPT_DIR/tools/Git/bin/bash.exe"
    ["2"]="CMD|cmd.exe"
    ["3"]="Total Commander|$SCRIPT_DIR/tools/TCWL/totalcmd64.exe"
    ["4"]="Trae|$SCRIPT_DIR/tools/Trae/trae.exe"
    ["5"]="Zed|$SCRIPT_DIR/tools/Zed/zed.exe"
    ["6"]="Zed OpenGL|$SCRIPT_DIR/tools/Zed/zed-opengl.exe"
    ["7"]="Chrome|$SCRIPT_DIR/tools/Google/Chrome/Application/chrome.exe"
    ["0"]="Exit|exit 0"
)

# Display menu
clear
echo "=== Launch Menu ==="
# Sort keys numerically and iterate
for key in $(echo "${!menu_items[@]}" | tr ' ' '\n' | sort -n); do
    IFS='|' read -r name command <<< "${menu_items[$key]}"
    echo "$key. $name"
done

# Get user input
echo -n "Enter option number: "
read -r option

# Execute selected command
if [[ -n "${menu_items[$option]}" ]]; then
    IFS='|' read -r name command <<< "${menu_items[$option]}"
    eval "$command"
else
    echo "Invalid input"
fi
