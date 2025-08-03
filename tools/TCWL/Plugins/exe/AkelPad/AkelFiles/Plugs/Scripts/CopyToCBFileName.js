///Copy to clipboard filename only 

var pFile = WScript.Arguments(0); 

if (pFile != '') 
{ 
  var AkelPad = new ActiveXObject("AkelPad.document"); 
  AkelPad.SetClipboardText(GetFileName(pFile)); 
} 

//Functions 
function GetFileName(file) 
{ 
  var i; 

  for (i = file.length - 1; i >= 0; --i) 
  { 
    if (file.charAt(i) == '\\') 
      return file.substr(i + 1, file.length - 1); 
  } 
} 