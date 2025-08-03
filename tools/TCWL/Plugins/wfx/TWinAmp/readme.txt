TWinAmp v 3.02 04.12.07

Filesystem plugin for Total Commander 7.0+
© 2004-2007 Pavel Dubrovsky

Read this first!

This is new version of TWinAmp plugin, based on my own TWinAmp2 plugin. Original sources has fully refactored, almost all reported bugs fixed. Also almost all new features of Total Commander 7.0 supported now: user custom columns in filesystem plugins, thumbnails, etc.
I plan fix all unfixed bugs, and leave this plugin forever. Source code of plugin also will be available from this moment.

Supported features:

+ Work with winamp playlist like with filesystem. Just copy whatever to plugin filesystem. All supported files can be added to Winamp playlist. Also you can copy files from playlist and delete it as usual!
+ MP3 ID3 tags editor. Just press Alt+Enter on mp3 file to call editor.
+ Saving playlist. Type "save" in commandline, and playlist will be saved in specified directory.
+ User columns support (NEW!). Now plugin support custom columns with mp3 ID3 tags. You can configure it in Custom columns section of TC Options.
+ Thumbnails support (NEW!). Press Ctrl+Shift+F1 in plugin filesystem, and plugin will search for tracks associated thumbnails.

Winamp 2.x/5.x supported, Winamp 1x/3.x not supported. In old Winamp 2.x versions some functions can not work properly.

Installation.

IMPORTANT NOTE: if you use old TWinAmp versions (1.x or 2.x) you MUST uninstall it!!!
Install plugin from archive as usual (just open it in TC and follow for autoinstall wizard instruction).

After that open network neighborhood and run TWinAmp. If you see "Winamp not found.!!!" file, run it, and plugin options dialog will be appear.

Configuration.

In options dialog you can change almost all plugin settings. In fact you must configure only two parameters:
WinampFolder. It is installation directory of Winamp. You can change value of this parameter by pressing "Set Winamp folder" button - just select this directory in apearred dialog.
WinampHomePath. Plugin use some Winamp files like main configuration file (winamp.ini) and main winamp playlist (winamp.m3u) for own purposes. This files can be placed in main Winamp directory (for old Winamp versions and/or for one-user configurations) or in user Application Data directory (for multi-user configurations). Plugin can search this files automatically, but in some cases they can't be found. So, user can select this files path by himself. Change value of "Winamp options&playlist directory" to select property value from:
- Auto. Plugin search this files by himself.
- Winamp directory. Plugin search files only in main winamp directory.
- %appdata%\winamp. Plugin search files only in user Application Data directory.
- User specified. Plugin search files only in user specified directory (directory selection dialog will be appeared).

Other parameters:

"Get file types from Winamp". Plugin deny copying files of all unsuported files. This button load list of all extensions, supported by Winamp, so this files can be copied.
"Select external editor". On Alt+Enter on filename in plugin filesystem, plugin run any specified program (usually it ID3 tags editor) and open selected file in it. You can select any program for this purpose. If no program selected, then internal ID3 editor will be used.
"Disable multiply entries". If user copy some files to plugin filesystem, and file with this filename already present, plugin will deny copying.
"Resize small preview images". In thumbnail mode plugin can resize small images, if thumbnails size bigger than original image. If this option checked, plugin will do it, otherwise images will be shown in original size.
"Autoswitch to thumbnails mode". If this option enabled, plugin will switch active TC panel to thumbnails mode every time.

ThumbnailNames key.

In thumbnails mode plugin tried to search images, associated with tracks. ThumbnailNames key in [Thumbnails] section describe a search rules.
Rules listed in key parameter as:

ThumbnailNames=Rule_1:Rule_2:Rule_3:Rule_4

Rule specifies the searched image file name (without extension, it is automatically substituted). The path to the image relative to the track file, if path isn't specified, then image searched in the track directory.

Sample:

ThumbnailNames=../cover:cover:/image/cover

specify set of three rules: 1) Search files "cover.jpg/jpeg/bmp" in parent directory; 2) Search files "cover.jpg/jpeg/bmp" in track directory; 3) Search files "cover.jpg/jpeg/bmp" in "image" subdirectory.

In the rules can be used this patterns:

%filename% - will be replaced to original track filename (without extension).
%filename.ext% - will be replaced to original track filename (with extension).
%artist% - will be replaced to artist name from ID3.
%album% - will be replaced to album name from ID3.
%title% - will be replaced to track title from ID3.
%tracknumber% - will be replaced to track number from ID3.
%year% - will be replaced to track year from ID3.
%genre% - will be replaced to track genre from ID3.
%comment% - will be replaced to track comment from ID3.

Sample:

ThumbnailNames=%filename.ext%:%album%:%album%_cover:%artist% - %title%

specify set of four rules: 1) Search files "track_name.ext.jpg/jpeg/bmp" (of course, original file extencion vill be used instead "ext") in track directory; 2) Search files "album_name.jpg/jpeg/bmp" in track directory; 3) Search files "album_name_cover.jpg/jpeg/bmp" in track directory; 4) Search files "artist - title.jpg/jpeg/bmp" in track directory.

Default key value is %filename%:album:cover:folder.
Embedded multimedia files images is not supported.

P.S.
I know, my english is very bad, so i'll be very pleased, if somebody help me rewrite this readme.

Pavel Dubrovsky.
ICQ 215168320