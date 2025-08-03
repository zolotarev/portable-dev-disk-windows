MSI plus plugin for Total Commander

Version: 0.6.0.1

Features:
	- Export/Import tables and streams from/to MSI files. 
	- Display dialogs stored in MSI using MSI API function.
	- Lists and extracts files present in File table in a structure defined by MSI package.
	  You can now see files listed using their real/installed file names.
	  
Install:
	1. Unzip the WCX to the directory with your wcx plugins (eg: c:\totalcmd\wcx)
	2. In Total Commander, go to Configuration - Options
	3. Open the 'Packer' tab
	4. Click 'Configure packer extension DLLs'
	5. Type 'msi' as the extension
	6. Click 'new type', and select the msi-plus.wcx
	7. Click OK


Limitations:
	- Some tables like _SummaryInformation and Binary can't be removed from a MSI file.
	- Please note when extracting files from the Files subfolder, that it is not possible to allways extract a file. 
	  This is due to a nature of msi installation packages. 
	  Here is the logic for files extraction:
	  1) Is the file embedded in a cab stored directly in MSI? If yes then extract a cab to temp and extract the file.
	  2) Is the file present in a cab present on relative path to MSI? If yes then extract the file directly from the cab.
	  3) If there is still no file present in Destination folder, try to locate the file using its admin relative path to MSI.
	     This is for cases where files are not packed in a cabs.
          4) If all of the above fails, then create a file with 0 byte size in a Destination folder.
	
msi-plus.ini:	
	- opening large MSI files containing many File table entries can take up to several minutes. You can tell the plugin not to resolve
	  File paths and not to display entries under Files directory. Simply create an ini file called msi-plus.ini in the same folder, 
	  where the plug-in is located and insert into the file section and key below:
	  ------------------msi-plus.wcx------------------
	  [Settings]
	  listFiles = false
	  ------------------msi-plus.wcx------------------
	- you can also let the plugin list files in one flat folder and not resolve directories based on info from Directory table.
	  This should also speed up the time taken to open an archive.
	  Set the value to resolveDirs to false:
	  ------------------msi-plus.wcx------------------
	  [Settings]
	  listFiles = true
	  resolveDirs = false
	  ------------------msi-plus.wcx------------------
	
	- If there is no msi-plus.ini found, default value is true for both listFiles and resolveDirs.
	  
	  
History:
	0.6.0.1	- Fixed bug with missing %tmp%\_tc folder when extracting files from a cab.
	0.6	- Added File list support, files can be extracted but not removed or added.
	0.5.1	- Fixed 'adasda' message bug.
	0.5.1	- MSP files are supported now, they are opened in READ-ONLY mode.
	0.5	- Fixed bug for wcxconnector under FAR. OEM characters should be correctly converted and MSI files
		  located under non English paths can be opened now.
		- Extension changed to *.idt for tables stored in MSI.
		- Added support for Binary table.
	0.4	- You can now remove/add tables from/to msi files.
	0.3	- Summary table is supported now.
	0.2	- Tables and streams are correctly updated after editing (F4) directly from Total Commander now.
	0.1	- Initial release.

Please reinstall plugin to get the delete tables feature if you've used this plug-in before.
If you have suggestion to improve or bug report, please feel free to contact me.

You can get the latest version at http://www.volny.cz/bembela/files/

Petr Bubela, pbubela@nbox.cz