@echo off
setlocal ENABLEDELAYEDEXPANSION

:: 1. Define the drive and path where the script is running
set "SCRIPT_DIR=%~dp0"
set "SCRIPT_DRIVE=%~d0"
echo Script is running from drive: %SCRIPT_DRIVE%
echo Script path: %SCRIPT_DIR%

:: 2. Set up custom directories in _data
set "CUSTOM_DATA=%SCRIPT_DIR%_data"

:: Create directories if they don't exist
if not exist "%CUSTOM_DATA%" mkdir "%CUSTOM_DATA%"
if not exist "%CUSTOM_DATA%\UserProfile" mkdir "%CUSTOM_DATA%\UserProfile"
if not exist "%CUSTOM_DATA%\UserProfile\AppData\Roaming" mkdir "%CUSTOM_DATA%\UserProfile\AppData\Roaming"
if not exist "%CUSTOM_DATA%\UserProfile\AppData\Local" mkdir "%CUSTOM_DATA%\UserProfile\AppData\Local"
if not exist "%CUSTOM_DATA%\Temp" mkdir "%CUSTOM_DATA%\Temp"

:: Set environment variables to use custom directories
set "USERPROFILE=%CUSTOM_DATA%\UserProfile"
set "APPDATA=%CUSTOM_DATA%\UserProfile\AppData\Roaming"
set "LOCALAPPDATA=%CUSTOM_DATA%\UserProfile\AppData\Local"
set "TEMP=%CUSTOM_DATA%\Temp"
set "TMP=%CUSTOM_DATA%\Temp"

:: Set system environment variables (uncomment if needed for persistent changes)
REM setx USERPROFILE "%CUSTOM_DATA%\UserProfile"
REM setx APPDATA "%CUSTOM_DATA%\AppData\Roaming"
REM setx LOCALAPPDATA "%CUSTOM_DATA%\AppData\Local"
REM setx TEMP "%CUSTOM_DATA%\Temp"
REM setx TMP "%CUSTOM_DATA%\Temp"

:: Update PATH with tools from this directory (uncomment setx for persistent changes)
set "NEW_PATH=%SCRIPT_DIR%tools\git\bin;%SCRIPT_DIR%tools\node;%PATH%"
set "PATH=%NEW_PATH%"
REM setx PATH "%NEW_PATH%"

:: 3. Run start.sh via Git Bash
echo Running start.sh via git-bash.exe...
"%SCRIPT_DIR%tools\git\bin\bash.exe" --login -i -c "\"%SCRIPT_DIR%start.sh\""
exit /b
