/// Open directories of argument files 

var WshShell = new ActiveXObject("WScript.Shell"); 

objArgs = WScript.Arguments; 
for (i = 0; i < objArgs.length; ++i) 
{ 
  var szFile = objArgs(i); 
  var szDir = GetParent(szFile); 

  var FSO = new ActiveXObject("Scripting.FileSystemObject"); 
  if (FSO.FolderExists(szDir)) 
  { 
    WshShell.Run('\"' + szDir + '\"'); 
  } 
} 

//Functions 
function GetParent(file) 
{ 
  var i; 

  for (i = file.length - 1; i >= 0; --i) 
  { 
    if (file.charAt(i) == '\\') 
      return file.substr(0, i); 
  } 
} 
