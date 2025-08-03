/// Insert contents of a file

var AkelPad=new ActiveXObject("AkelPad.document");

//Options
var pFilter="Text files (*.txt)\x00*.txt\x00All Files (*.*)\x00*.*\x00\x00";
var nFilterIndex=2;

var hMainWnd=AkelPad.GetMainWnd();
var pInitialFile=AkelPad.GetEditFile(0);
var pFile;

if (hMainWnd)
{
  if (AkelPad.IsOldWindows())
    pFile=FileOpenDialogA(hMainWnd, pInitialFile, pFilter, nFilterIndex);
  else
    pFile=FileOpenDialogW(hMainWnd, pInitialFile, pFilter, nFilterIndex);

  if (pFile)
  {
    var OD_ADT_BINARY_ERROR    =1
    var OD_ADT_REG_CODEPAGE    =2
    var OD_ADT_DETECT_CODEPAGE =4
    var OD_ADT_DETECT_BOM      =8

    var nFlags=OD_ADT_BINARY_ERROR|OD_ADT_DETECT_CODEPAGE|OD_ADT_DETECT_BOM;
    var nCodePage=0;
    var nBOM=0;
    var pText;

    if (pText=AkelPad.ReadFile(pFile, nFlags, nCodePage, nBOM))
    {
      AkelPad.ReplaceSel(pText);
    }
  }
}


//Functions
function FileOpenDialogA(hWnd, pInitialFile, pFilter, nFilterIndex)
{
  var DT_ANSI    =0
  var DT_UNICODE =1
  var DT_WORD    =2
  var DT_DWORD   =3

  var nFlags=0x880804; //OFN_HIDEREADONLY|OFN_PATHMUSTEXIST|OFN_EXPLORER|OFN_ENABLESIZING
  var lpStructure;
  var lpFilterBuffer;
  var lpFileBuffer;
  var oFunction;
  var pResultFile="";
  var nCallResult;

  if (lpFilterBuffer=AkelPad.MemAlloc(256))
  {
    AkelPad.MemCopy(lpFilterBuffer, pFilter.substr(0, 255), DT_ANSI);

    if (lpFileBuffer=AkelPad.MemAlloc(256))
    {
      AkelPad.MemCopy(lpFileBuffer, pInitialFile.substr(0, 255), DT_ANSI);

      if (lpStructure=AkelPad.MemAlloc(76))  //sizeof(OPENFILENAMEA)
      {
        //Fill structure
        AkelPad.MemCopy(lpStructure, 76, DT_DWORD);                   //lStructSize
        AkelPad.MemCopy(lpStructure + 4, hWnd, DT_DWORD);             //hwndOwner
        AkelPad.MemCopy(lpStructure + 12, lpFilterBuffer, DT_DWORD);  //lpstrFilter
        AkelPad.MemCopy(lpStructure + 24, nFilterIndex, DT_DWORD);    //nFilterIndex
        AkelPad.MemCopy(lpStructure + 28, lpFileBuffer, DT_DWORD);    //lpstrFile
        AkelPad.MemCopy(lpStructure + 32, 256, DT_DWORD);             //nMaxFile
        AkelPad.MemCopy(lpStructure + 52, nFlags, DT_DWORD);          //Flags

        if (oFunction=AkelPad.SystemFunction())
        {
          //Call dialog
          oFunction.AddParameter(lpStructure);
          nCallResult=oFunction.Call("comdlg32::GetOpenFileNameA");

          //Result file
          if (nCallResult) pResultFile=AkelPad.MemRead(lpFileBuffer, DT_ANSI);
        }
        AkelPad.MemFree(lpStructure);
      }
      AkelPad.MemFree(lpFileBuffer);
    }
    AkelPad.MemFree(lpFilterBuffer);
  }
  return pResultFile;
}

function FileOpenDialogW(hWnd, pInitialFile, pFilter, nFilterIndex)
{
  var DT_ANSI    =0
  var DT_UNICODE =1
  var DT_WORD    =2
  var DT_DWORD   =3

  var nFlags=0x880804; //OFN_HIDEREADONLY|OFN_PATHMUSTEXIST|OFN_EXPLORER|OFN_ENABLESIZING
  var lpStructure;
  var lpFilterBuffer;
  var lpFileBuffer;
  var oFunction;
  var pResultFile="";
  var nCallResult;

  if (lpFilterBuffer=AkelPad.MemAlloc(512))
  {
    AkelPad.MemCopy(lpFilterBuffer, pFilter.substr(0, 255), DT_UNICODE);

    if (lpFileBuffer=AkelPad.MemAlloc(512))
    {
      AkelPad.MemCopy(lpFileBuffer, pInitialFile.substr(0, 255), DT_UNICODE);

      if (lpStructure=AkelPad.MemAlloc(76))  //sizeof(OPENFILENAMEW)
      {
        //Fill structure
        AkelPad.MemCopy(lpStructure, 76, DT_DWORD);                   //lStructSize
        AkelPad.MemCopy(lpStructure + 4, hWnd, DT_DWORD);             //hwndOwner
        AkelPad.MemCopy(lpStructure + 12, lpFilterBuffer, DT_DWORD);  //lpstrFilter
        AkelPad.MemCopy(lpStructure + 24, nFilterIndex, DT_DWORD);    //nFilterIndex
        AkelPad.MemCopy(lpStructure + 28, lpFileBuffer, DT_DWORD);    //lpstrFile
        AkelPad.MemCopy(lpStructure + 32, 256, DT_DWORD);             //nMaxFile
        AkelPad.MemCopy(lpStructure + 52, nFlags, DT_DWORD);          //Flags

        if (oFunction=AkelPad.SystemFunction())
        {
          //Call dialog
          oFunction.AddParameter(lpStructure);
          nCallResult=oFunction.Call("comdlg32::GetOpenFileNameW");

          //Result file
          if (nCallResult) pResultFile=AkelPad.MemRead(lpFileBuffer, DT_UNICODE);
        }
        AkelPad.MemFree(lpStructure);
      }
      AkelPad.MemFree(lpFileBuffer);
    }
    AkelPad.MemFree(lpFilterBuffer);
  }
  return pResultFile;
}
