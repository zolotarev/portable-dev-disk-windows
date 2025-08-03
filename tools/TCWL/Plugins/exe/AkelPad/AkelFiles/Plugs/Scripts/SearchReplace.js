/// Search and replace using regular expressions (custom dialog)

var AkelPad=new ActiveXObject("AkelPad.document");
var WshShell=new ActiveXObject("WScript.shell");

var DT_ANSI    =0
var DT_UNICODE =1
var DT_WORD    =2
var DT_DWORD   =3

var BT_FINDNEXT   =1
var BT_REPLACE    =2
var BT_REPLACEALL =3

var DN_DOWN      =0x00000001
var DN_UP        =0x00000002
var DN_BEGINNING =0x00000004
var DN_SELECTION =0x00000008
var DN_ALLFILES  =0x00000010

//Options
var pFindIt="";
var pReplaceWith="";
var bSensitive=false;
var bMultiline=false;
var bEscSequences=false;
var nDirection=DN_DOWN;

var hMainWnd=AkelPad.GetMainWnd();
var oFunction=AkelPad.SystemFunction();
var hInstanceDLL=AkelPad.GetInstanceDll();
var pScriptName=WScript.ScriptName;
var hWndDialog;
var hWndWhat;
var hWndStatic;
var hWndCase;
var hWndGlobal;
var hWndMultiline;
var hWndEscSequences;
var hWndGroup;
var hWndDown;
var hWndUp;
var hWndBeginning;
var hWndSelection;
var hWndAllFiles;
var hWndFindNext;
var hWndReplace;
var hWndReplaceAll;
var hWndCancel;
var hGuiFont;
var lpBuffer;
var nFindItLength;
var nSearchResult;
var nButton=0;
var pReplaceWithEsc;

if (hMainWnd)
{
  if (ScriptEngineMajorVersion() <= 5 && ScriptEngineMinorVersion() < 5)
  {
    AkelPad.MessageBox(hMainWnd, GetLangString(0), pScriptName, 48 /*MB_ICONEXCLAMATION*/);
    WScript.Quit();
  }

  if (AkelPad.WindowRegisterClass(pScriptName))
  {
    if (lpBuffer=AkelPad.MemAlloc(256))
    {
      //Create dialog
      AkelPad.MemCopy(lpBuffer, pScriptName, DT_ANSI);
      oFunction.AddParameter(0);
      oFunction.AddParameter(lpBuffer);
      oFunction.AddParameter(0);
      oFunction.AddParameter(0x90CA0000);     //WS_VISIBLE|WS_POPUP|WS_CAPTION|WS_SYSMENU|WS_MINIMIZEBOX
      oFunction.AddParameter(0);
      oFunction.AddParameter(0);
      oFunction.AddParameter(392);
      oFunction.AddParameter(223);
      oFunction.AddParameter(hMainWnd);
      oFunction.AddParameter(0);              //ID
      oFunction.AddParameter(hInstanceDLL);
      oFunction.AddParameter(DialogCallbackA); //Script function callback. To use it class must be registered by WindowRegisterClass.
      hWndDialog=oFunction.Call("user32::CreateWindowExA");

      if (hWndDialog)
      {
        //Message loop
        AkelPad.WindowGetMessage();
      }
      AkelPad.MemFree(lpBuffer);
    }
    AkelPad.WindowUnregisterClass(pScriptName);
  }
}

function DialogCallbackA(hWnd, uMsg, wParam, lParam)
{
  if (uMsg == 1)  //WM_CREATE
  {
    try
    {
      pFindIt=WshShell.RegRead("HKCU\\Software\\Akelsoft\\AkelPad\\Plugs\\Scripts\\SearchReplace\\Find");
      pReplaceWith=WshShell.RegRead("HKCU\\Software\\Akelsoft\\AkelPad\\Plugs\\Scripts\\SearchReplace\\Replace");
      bSensitive=WshShell.RegRead("HKCU\\Software\\Akelsoft\\AkelPad\\Plugs\\Scripts\\SearchReplace\\Sensitive");
      bMultiline=WshShell.RegRead("HKCU\\Software\\Akelsoft\\AkelPad\\Plugs\\Scripts\\SearchReplace\\Multiline");
      bEscSequences=WshShell.RegRead("HKCU\\Software\\Akelsoft\\AkelPad\\Plugs\\Scripts\\SearchReplace\\EscSequences");
      nDirection=WshShell.RegRead("HKCU\\Software\\Akelsoft\\AkelPad\\Plugs\\Scripts\\SearchReplace\\Direction");
    }
    catch (nError)
    {
    }

    oFunction.AddParameter(17);  //DEFAULT_GUI_FONT
    hGuiFont=oFunction.Call("gdi32::GetStockObject");

    //Dialog caption
    AkelPad.MemCopy(lpBuffer, pScriptName, DT_ANSI);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(lpBuffer);
    oFunction.Call("user32::SetWindowTextA");


    ////Static window What

    //Create window
    AkelPad.MemCopy(lpBuffer, "STATIC", DT_ANSI);
    oFunction.AddParameter(0);
    oFunction.AddParameter(lpBuffer);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x50000000);  //WS_VISIBLE|WS_CHILD
    oFunction.AddParameter(6);
    oFunction.AddParameter(18);
    oFunction.AddParameter(33);
    oFunction.AddParameter(20);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(-1);          //ID
    oFunction.AddParameter(hInstanceDLL);
    oFunction.AddParameter(0);
    hWndStatic=oFunction.Call("user32::CreateWindowExA");

    //Set font and text
    SetWindowFontAndTextA(hWndStatic, hGuiFont, GetLangString(2));


    ////Edit window What

    //Create window
    AkelPad.MemCopy(lpBuffer, "EDIT", DT_ANSI);
    oFunction.AddParameter(0x200);       //WS_EX_CLIENTEDGE
    oFunction.AddParameter(lpBuffer);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x50010080);  //WS_VISIBLE|WS_CHILD|WS_TABSTOP|ES_AUTOHSCROLL
    oFunction.AddParameter(41);
    oFunction.AddParameter(15);
    oFunction.AddParameter(240);
    oFunction.AddParameter(20);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(1001);        //ID
    oFunction.AddParameter(hInstanceDLL);
    oFunction.AddParameter(0);
    hWndWhat=oFunction.Call("user32::CreateWindowExA");

    //Set font and text
    {
      var nSelStart;
      var nSelEnd;

      nSelStart=AkelPad.GetSelStart();
      nSelEnd=AkelPad.GetSelEnd();

      if (nSelStart != nSelEnd)
        SetWindowFontAndTextA(hWndWhat, hGuiFont, AkelPad.GetSelText());
      else
        SetWindowFontAndTextA(hWndWhat, hGuiFont, pFindIt);
    }

    //Select text
    AkelPad.SendMessage(hWndWhat, 177 /*EM_SETSEL*/, 0, -1);


    ////Static window With

    //Create window
    AkelPad.MemCopy(lpBuffer, "STATIC", DT_ANSI);
    oFunction.AddParameter(0);
    oFunction.AddParameter(lpBuffer);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x50000000);  //WS_VISIBLE|WS_CHILD
    oFunction.AddParameter(6);
    oFunction.AddParameter(41);
    oFunction.AddParameter(33);
    oFunction.AddParameter(20);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(-1);          //ID
    oFunction.AddParameter(hInstanceDLL);
    oFunction.AddParameter(0);
    hWndStatic=oFunction.Call("user32::CreateWindowExA");

    //Set font and text
    SetWindowFontAndTextA(hWndStatic, hGuiFont, GetLangString(3));


    ////Edit window With

    //Create window
    AkelPad.MemCopy(lpBuffer, "EDIT", DT_ANSI);
    oFunction.AddParameter(0x200);       //WS_EX_CLIENTEDGE
    oFunction.AddParameter(lpBuffer);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x50010080);  //WS_VISIBLE|WS_CHILD|WS_TABSTOP|ES_AUTOHSCROLL
    oFunction.AddParameter(41);
    oFunction.AddParameter(37);
    oFunction.AddParameter(240);
    oFunction.AddParameter(20);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(1002);        //ID
    oFunction.AddParameter(hInstanceDLL);
    oFunction.AddParameter(0);
    hWndWith=oFunction.Call("user32::CreateWindowExA");

    //Set font and text
    SetWindowFontAndTextA(hWndWith, hGuiFont, pReplaceWith);


    ////Checkbox Sensitive

    //Create window
    AkelPad.MemCopy(lpBuffer, "BUTTON", DT_ANSI);
    oFunction.AddParameter(0);
    oFunction.AddParameter(lpBuffer);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x50010003);  //WS_VISIBLE|WS_CHILD|WS_TABSTOP|BS_AUTOCHECKBOX
    oFunction.AddParameter(14);
    oFunction.AddParameter(70);
    oFunction.AddParameter(158);
    oFunction.AddParameter(20);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(1003);        //ID
    oFunction.AddParameter(hInstanceDLL);
    oFunction.AddParameter(0);
    hWndCase=oFunction.Call("user32::CreateWindowExA");

    //Set font and text
    SetWindowFontAndTextA(hWndCase, hGuiFont, GetLangString(4));


    ////Checkbox Multiline

    //Create window
    AkelPad.MemCopy(lpBuffer, "BUTTON", DT_ANSI);
    oFunction.AddParameter(0);
    oFunction.AddParameter(lpBuffer);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x50010003);  //WS_VISIBLE|WS_CHILD|WS_TABSTOP|BS_AUTOCHECKBOX
    oFunction.AddParameter(14);
    oFunction.AddParameter(91);
    oFunction.AddParameter(158);
    oFunction.AddParameter(20);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(1004);        //ID
    oFunction.AddParameter(hInstanceDLL);
    oFunction.AddParameter(0);
    hWndMultiline=oFunction.Call("user32::CreateWindowExA");

    //Set font and text
    SetWindowFontAndTextA(hWndMultiline, hGuiFont, GetLangString(6));


    ////Checkbox Esc-sequences

    //Create window
    AkelPad.MemCopy(lpBuffer, "BUTTON", DT_ANSI);
    oFunction.AddParameter(0);
    oFunction.AddParameter(lpBuffer);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x50010003);  //WS_VISIBLE|WS_CHILD|WS_TABSTOP|BS_AUTOCHECKBOX
    oFunction.AddParameter(14);
    oFunction.AddParameter(112);
    oFunction.AddParameter(158);
    oFunction.AddParameter(20);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(1005);        //ID
    oFunction.AddParameter(hInstanceDLL);
    oFunction.AddParameter(0);
    hWndEscSequences=oFunction.Call("user32::CreateWindowExA");

    //Set font and text
    SetWindowFontAndTextA(hWndEscSequences, hGuiFont, GetLangString(7));


    ////GroupBox 1

    //Create window
    AkelPad.MemCopy(lpBuffer, "BUTTON", DT_ANSI);
    oFunction.AddParameter(0);
    oFunction.AddParameter(lpBuffer);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x50000007);  //WS_VISIBLE|WS_CHILD|BS_GROUPBOX
    oFunction.AddParameter(182);
    oFunction.AddParameter(67);
    oFunction.AddParameter(99);
    oFunction.AddParameter(94);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(-1);        //ID
    oFunction.AddParameter(hInstanceDLL);
    oFunction.AddParameter(0);
    hWndGroup=oFunction.Call("user32::CreateWindowExA");

    //Set font and text
    SetWindowFontAndTextA(hWndGroup, hGuiFont, GetLangString(8));


    ////Radiobutton Down

    //Create window
    AkelPad.MemCopy(lpBuffer, "BUTTON", DT_ANSI);
    oFunction.AddParameter(0);
    oFunction.AddParameter(lpBuffer);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x50010009);  //WS_VISIBLE|WS_CHILD|WS_TABSTOP|BS_AUTORADIOBUTTON
    oFunction.AddParameter(189);
    oFunction.AddParameter(83);
    oFunction.AddParameter(90);
    oFunction.AddParameter(16);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(1006);        //ID
    oFunction.AddParameter(hInstanceDLL);
    oFunction.AddParameter(0);
    hWndDown=oFunction.Call("user32::CreateWindowExA");

    //Set font and text
    SetWindowFontAndTextA(hWndDown, hGuiFont, GetLangString(9));


    ////Radiobutton Up

    //Create window
    AkelPad.MemCopy(lpBuffer, "BUTTON", DT_ANSI);
    oFunction.AddParameter(0);
    oFunction.AddParameter(lpBuffer);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x50010009);  //WS_VISIBLE|WS_CHILD|WS_TABSTOP|BS_AUTORADIOBUTTON
    oFunction.AddParameter(189);
    oFunction.AddParameter(101);
    oFunction.AddParameter(90);
    oFunction.AddParameter(16);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(1007);        //ID
    oFunction.AddParameter(hInstanceDLL);
    oFunction.AddParameter(0);
    hWndUp=oFunction.Call("user32::CreateWindowExA");

    //Set font and text
    SetWindowFontAndTextA(hWndUp, hGuiFont, GetLangString(10));


    ////Radiobutton Beginning

    //Create window
    AkelPad.MemCopy(lpBuffer, "BUTTON", DT_ANSI);
    oFunction.AddParameter(0);
    oFunction.AddParameter(lpBuffer);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x50010009);  //WS_VISIBLE|WS_CHILD|WS_TABSTOP|BS_AUTORADIOBUTTON
    oFunction.AddParameter(189);
    oFunction.AddParameter(119);
    oFunction.AddParameter(90);
    oFunction.AddParameter(16);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(1008);        //ID
    oFunction.AddParameter(hInstanceDLL);
    oFunction.AddParameter(0);
    hWndBeginning=oFunction.Call("user32::CreateWindowExA");

    //Set font and text
    SetWindowFontAndTextA(hWndBeginning, hGuiFont, GetLangString(11));


    ////Radiobutton Selection

    //Create window
    AkelPad.MemCopy(lpBuffer, "BUTTON", DT_ANSI);
    oFunction.AddParameter(0);
    oFunction.AddParameter(lpBuffer);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x50010009);  //WS_VISIBLE|WS_CHILD|WS_TABSTOP|BS_AUTORADIOBUTTON
    oFunction.AddParameter(189);
    oFunction.AddParameter(137);
    oFunction.AddParameter(90);
    oFunction.AddParameter(16);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(1009);        //ID
    oFunction.AddParameter(hInstanceDLL);
    oFunction.AddParameter(0);
    hWndSelection=oFunction.Call("user32::CreateWindowExA");

    //Set font and text
    SetWindowFontAndTextA(hWndSelection, hGuiFont, GetLangString(12));


    if (AkelPad.IsMDI())
    {
      ////Radiobutton AllFiles

      //Create window
      AkelPad.MemCopy(lpBuffer, "BUTTON", DT_ANSI);
      oFunction.AddParameter(0);
      oFunction.AddParameter(lpBuffer);
      oFunction.AddParameter(0);
      oFunction.AddParameter(0x50010009);  //WS_VISIBLE|WS_CHILD|WS_TABSTOP|BS_AUTORADIOBUTTON
      oFunction.AddParameter(189);
      oFunction.AddParameter(164);
      oFunction.AddParameter(90);
      oFunction.AddParameter(16);
      oFunction.AddParameter(hWnd);
      oFunction.AddParameter(1010);        //ID
      oFunction.AddParameter(hInstanceDLL);
      oFunction.AddParameter(0);
      hWndAllFiles=oFunction.Call("user32::CreateWindowExA");

      //Set font and text
      SetWindowFontAndTextA(hWndAllFiles, hGuiFont, GetLangString(13));


      ////GroupBox 2

      //Create window
      AkelPad.MemCopy(lpBuffer, "BUTTON", DT_ANSI);
      oFunction.AddParameter(0);
      oFunction.AddParameter(lpBuffer);
      oFunction.AddParameter(0);
      oFunction.AddParameter(0x50000007);  //WS_VISIBLE|WS_CHILD|BS_GROUPBOX
      oFunction.AddParameter(182);
      oFunction.AddParameter(153);
      oFunction.AddParameter(99);
      oFunction.AddParameter(31);
      oFunction.AddParameter(hWnd);
      oFunction.AddParameter(-1);        //ID
      oFunction.AddParameter(hInstanceDLL);
      oFunction.AddParameter(0);
      hWndGroup=oFunction.Call("user32::CreateWindowExA");

      //Set font and text
      SetWindowFontAndTextA(hWndGroup, hGuiFont, "");
    }


    ////Button window FindNext

    //Create window
    AkelPad.MemCopy(lpBuffer, "BUTTON", DT_ANSI);
    oFunction.AddParameter(0);
    oFunction.AddParameter(lpBuffer);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x50010001);  //WS_VISIBLE|WS_CHILD|WS_TABSTOP|BS_DEFPUSHBUTTON
    oFunction.AddParameter(294);
    oFunction.AddParameter(10);
    oFunction.AddParameter(81);
    oFunction.AddParameter(23);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(1011);           //ID
    oFunction.AddParameter(hInstanceDLL);
    oFunction.AddParameter(0);
    hWndFindNext=oFunction.Call("user32::CreateWindowExA");

    //Set font and text
    SetWindowFontAndTextA(hWndFindNext, hGuiFont, GetLangString(14));


    ////Button window Replace

    //Create window
    AkelPad.MemCopy(lpBuffer, "BUTTON", DT_ANSI);
    oFunction.AddParameter(0);
    oFunction.AddParameter(lpBuffer);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x50010000);  //WS_VISIBLE|WS_CHILD|WS_TABSTOP
    oFunction.AddParameter(294);
    oFunction.AddParameter(37);
    oFunction.AddParameter(81);
    oFunction.AddParameter(23);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(1012);           //ID
    oFunction.AddParameter(hInstanceDLL);
    oFunction.AddParameter(0);
    hWndReplace=oFunction.Call("user32::CreateWindowExA");

    //Set font and text
    SetWindowFontAndTextA(hWndReplace, hGuiFont, GetLangString(15));


    ////Button window ReplaceAll

    //Create window
    AkelPad.MemCopy(lpBuffer, "BUTTON", DT_ANSI);
    oFunction.AddParameter(0);
    oFunction.AddParameter(lpBuffer);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x50010000);  //WS_VISIBLE|WS_CHILD|WS_TABSTOP
    oFunction.AddParameter(294);
    oFunction.AddParameter(63);
    oFunction.AddParameter(81);
    oFunction.AddParameter(23);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(1013);           //ID
    oFunction.AddParameter(hInstanceDLL);
    oFunction.AddParameter(0);
    hWndReplaceAll=oFunction.Call("user32::CreateWindowExA");

    //Set font and text
    SetWindowFontAndTextA(hWndReplaceAll, hGuiFont, GetLangString(16));


    ////Button window Cancel

    //Create window
    AkelPad.MemCopy(lpBuffer, "BUTTON", DT_ANSI);
    oFunction.AddParameter(0);
    oFunction.AddParameter(lpBuffer);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x50010000);  //WS_VISIBLE|WS_CHILD|WS_TABSTOP
    oFunction.AddParameter(294);
    oFunction.AddParameter(89);
    oFunction.AddParameter(81);
    oFunction.AddParameter(23);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(2);           //ID
    oFunction.AddParameter(hInstanceDLL);
    oFunction.AddParameter(0);
    hWndCancel=oFunction.Call("user32::CreateWindowExA");

    //Set font and text
    SetWindowFontAndTextA(hWndCancel, hGuiFont, GetLangString(1));


    //Checks
    if (bSensitive) AkelPad.SendMessage(hWndCase, 241 /*BM_SETCHECK*/, 1 /*BST_CHECKED*/, 0);
    if (bMultiline) AkelPad.SendMessage(hWndMultiline, 241 /*BM_SETCHECK*/, 1 /*BST_CHECKED*/, 0);
    if (bEscSequences) AkelPad.SendMessage(hWndEscSequences, 241 /*BM_SETCHECK*/, 1 /*BST_CHECKED*/, 0);

    if (nDirection == DN_ALLFILES)
    {
      if (AkelPad.IsMDI())
        AkelPad.SendMessage(hWndAllFiles, 241 /*BM_SETCHECK*/, 1 /*BST_CHECKED*/, 0);
      else
        nDirection=DN_DOWN;
    }
    else if (nDirection == DN_BEGINNING) AkelPad.SendMessage(hWndBeginning, 241 /*BM_SETCHECK*/, 1 /*BST_CHECKED*/, 0);
    else if (nDirection == DN_SELECTION) AkelPad.SendMessage(hWndSelection, 241 /*BM_SETCHECK*/, 1 /*BST_CHECKED*/, 0);

    if (nDirection == DN_DOWN) AkelPad.SendMessage(hWndDown, 241 /*BM_SETCHECK*/, 1 /*BST_CHECKED*/, 0);
    else if (nDirection == DN_UP) AkelPad.SendMessage(hWndUp, 241 /*BM_SETCHECK*/, 1 /*BST_CHECKED*/, 0);

    //Center dialog
    CenterWindow(hMainWnd, hWnd);
  }
  else if (uMsg == 7)  //WM_SETFOCUS
  {
    oFunction.AddParameter(hWndWhat);
    oFunction.Call("user32::SetFocus");
  }
  else if (uMsg == 256)  //WM_KEYDOWN
  {
    if (wParam == 27)  //VK_ESCAPE
    {
      //Escape key pushes Cancel button
      oFunction.AddParameter(hWndDialog);
      oFunction.AddParameter(273);  //WM_COMMAND
      oFunction.AddParameter(2);    //"Cancel"
      oFunction.AddParameter(0);
      oFunction.Call("user32::PostMessageA");
    }
    else if (wParam == 13)  //VK_RETURN
    {
      //Return key pushes OK button
      oFunction.AddParameter(hWndDialog);
      oFunction.AddParameter(273);  //WM_COMMAND
      oFunction.AddParameter(1011); //"FindNext"
      oFunction.AddParameter(0);
      oFunction.Call("user32::PostMessageA");
    }
  }
  else if (uMsg == 273)  //WM_COMMAND
  {
    if ((wParam & 0xffff) == 1001)
    {
      oFunction.AddParameter(hWndWhat);
      nFindItLength=oFunction.Call("user32::GetWindowTextLengthA");

      if (nFindItLength)
      {
        EnableWindow(hWndFindNext, true);
        EnableWindow(hWndReplace, true);
        EnableWindow(hWndReplaceAll, true);
      }
      else
      {
        EnableWindow(hWndFindNext, false);
        EnableWindow(hWndReplace, false);
        EnableWindow(hWndReplaceAll, false);
      }
    }
    else if ((wParam & 0xffff) == 1003 ||   //"Sensitive"
             (wParam & 0xffff) == 1004 ||   //"Multiline"
             (wParam & 0xffff) == 1005)     //"Esc-sequences"
    {
      if ((wParam & 0xffff) == 1003)
        bSensitive=AkelPad.SendMessage(hWndCase, 240 /*BM_GETCHECK*/, 0, 0);
      else if ((wParam & 0xffff) == 1004)
        bMultiline=AkelPad.SendMessage(hWndMultiline, 240 /*BM_GETCHECK*/, 0, 0);
      else if ((wParam & 0xffff) == 1005)
        bEscSequences=AkelPad.SendMessage(hWndEscSequences, 240 /*BM_GETCHECK*/, 0, 0);
    }
    else if ((wParam & 0xffff) == 1006 ||   //"Down"
             (wParam & 0xffff) == 1007 ||   //"Up"
             (wParam & 0xffff) == 1008 ||   //"Beginning"
             (wParam & 0xffff) == 1009 ||   //"Selection"
             (wParam & 0xffff) == 1010)     //"AllFiles"
    {
      if (nDirection & DN_BEGINNING)
        AkelPad.SendMessage(hWndBeginning, 243 /*BM_SETSTATE*/, false, 0);
      else if (nDirection & DN_ALLFILES)
        AkelPad.SendMessage(hWndAllFiles, 243 /*BM_SETSTATE*/, false, 0);

      if ((wParam & 0xffff) == 1006)
        nDirection=DN_DOWN;
      else if ((wParam & 0xffff) == 1007)
        nDirection=DN_UP;
      else if ((wParam & 0xffff) == 1008)
        nDirection=DN_BEGINNING;
      else if ((wParam & 0xffff) == 1009)
        nDirection=DN_SELECTION;
      else if ((wParam & 0xffff) == 1010)
        nDirection=DN_ALLFILES;
    }
    else if ((wParam & 0xffff) == 1011 ||   //"FindNext"
             (wParam & 0xffff) == 1012 ||   //"Replace"
             (wParam & 0xffff) == 1013)     //"ReplaceAll"
    {
      if ((wParam & 0xffff) == 1011)
        nButton=BT_FINDNEXT;
      else if ((wParam & 0xffff) == 1012)
        nButton=BT_REPLACE;
      else if ((wParam & 0xffff) == 1013)
        nButton=BT_REPLACEALL;

      oFunction.AddParameter(hWndWhat);
      oFunction.AddParameter(lpBuffer);
      oFunction.AddParameter(256);
      oFunction.Call("user32::GetWindowTextA");
      pFindIt=AkelPad.MemRead(lpBuffer, DT_ANSI);

      oFunction.AddParameter(hWndWith);
      oFunction.AddParameter(lpBuffer);
      oFunction.AddParameter(256);
      oFunction.Call("user32::GetWindowTextA");
      pReplaceWith=AkelPad.MemRead(lpBuffer, DT_ANSI);

      pReplaceWithEsc=pReplaceWith;
      if (bEscSequences)
      {
        pReplaceWithEsc=pReplaceWithEsc.replace(/\\\\/g, "\0");
        if (pReplaceWithEsc.search(/\\[^rnt]/g) != -1)
        {
          AkelPad.MessageBox(hWndDialog, GetLangString(17), pScriptName, 16 /*MB_ICONERROR*/);
          return 0;
        }
        pReplaceWithEsc=pReplaceWithEsc.replace(/(?:\\r\\n|\\r|\\n)/g, "\r");
        pReplaceWithEsc=pReplaceWithEsc.replace(/\\t/g, "\t");
        pReplaceWithEsc=pReplaceWithEsc.replace(/\0/g, "\\");
      }

      nSearchResult=SearchReplace();

      if (nSearchResult == -1)
      {
        if (nDirection & DN_BEGINNING)
        {
          AkelPad.SendMessage(hWndBeginning, 243 /*BM_SETSTATE*/, false, 0);
          nDirection&=~DN_DOWN;
        }
        else if (nDirection & DN_ALLFILES)
        {
          AkelPad.SendMessage(hWndAllFiles, 243 /*BM_SETSTATE*/, false, 0);
          nDirection&=~DN_DOWN;
        }
      }
      else
      {
        if (nDirection == DN_BEGINNING)
        {
          AkelPad.SendMessage(hWndBeginning, 243 /*BM_SETSTATE*/, true, 0);
          nDirection|=DN_DOWN;
        }
        else if (nDirection == DN_ALLFILES)
        {
          AkelPad.SendMessage(hWndAllFiles, 243 /*BM_SETSTATE*/, true, 0);
          nDirection|=DN_DOWN;
        }
      }
    }
    else if ((wParam & 0xffff) == 2)  //"Cancel"
    {
      oFunction.AddParameter(hWndDialog);
      oFunction.AddParameter(16);  //WM_CLOSE
      oFunction.AddParameter(0);
      oFunction.AddParameter(0);
      oFunction.Call("user32::PostMessageA");
    }
  }
  else if (uMsg == 16)  //WM_CLOSE
  {
    if (nDirection != DN_DOWN) nDirection&=~DN_DOWN;
    WshShell.RegWrite("HKCU\\Software\\Akelsoft\\AkelPad\\Plugs\\Scripts\\SearchReplace\\Find", pFindIt, "REG_SZ");
    WshShell.RegWrite("HKCU\\Software\\Akelsoft\\AkelPad\\Plugs\\Scripts\\SearchReplace\\Replace", pReplaceWith, "REG_SZ");
    WshShell.RegWrite("HKCU\\Software\\Akelsoft\\AkelPad\\Plugs\\Scripts\\SearchReplace\\Sensitive", bSensitive, "REG_DWORD");
    WshShell.RegWrite("HKCU\\Software\\Akelsoft\\AkelPad\\Plugs\\Scripts\\SearchReplace\\Multiline", bMultiline, "REG_DWORD");
    WshShell.RegWrite("HKCU\\Software\\Akelsoft\\AkelPad\\Plugs\\Scripts\\SearchReplace\\EscSequences", bEscSequences, "REG_DWORD");
    WshShell.RegWrite("HKCU\\Software\\Akelsoft\\AkelPad\\Plugs\\Scripts\\SearchReplace\\Direction", nDirection, "REG_DWORD");

    //Destroy dialog
    oFunction.AddParameter(hWnd);
    oFunction.Call("user32::DestroyWindow");
  }
  else if (uMsg == 2)  //WM_DESTROY
  {
    //Exit message loop
    oFunction.AddParameter(0);
    oFunction.Call("user32::PostQuitMessage");
  }
  return 0;
}

function SearchReplace()
{
  var hWndInitialEdit;
  var hWndCurrentEdit;
  var oPattern;
  var pSelText;
  var pArray;
  var pResult;
  var nInitialSelStart;
  var nInitialSelEnd;
  var nSelStart;
  var nSelEnd;
  var nError;
  var nResult=-1;
  var i;

  hWndInitialEdit=AkelPad.GetEditWnd();
  hWndCurrentEdit=hWndInitialEdit;
  oPattern=new RegExp(pFindIt, (bSensitive?"":"i") + (nButton == BT_REPLACEALL || nDirection & DN_UP?"g":"") + (bMultiline?"m":""));

  while (1)
  {
    nInitialSelStart=AkelPad.GetSelStart();
    nInitialSelEnd=AkelPad.GetSelEnd();

    if (nButton == BT_REPLACE)
    {
      if (nInitialSelStart != nInitialSelEnd)
      {
        pSelText=AkelPad.GetSelText();

        if (pArray=pSelText.match(oPattern))
        {
          if (pArray.index == 0 && pArray[0].length == (nInitialSelEnd - nInitialSelStart))
          {
            pResult=pSelText.replace(oPattern, pReplaceWithEsc);
            AkelPad.ReplaceSel(pResult);

            nInitialSelStart=AkelPad.GetSelStart();
            nInitialSelEnd=AkelPad.GetSelEnd();
          }
        }
      }
      nButton=BT_FINDNEXT;
    }

    if (nDirection & DN_DOWN)
    {
      if (nButton == BT_FINDNEXT)
      {
        nSelStart=nInitialSelEnd;
        nSelEnd=-1;
      }
      else
      {
        nSelStart=nInitialSelStart;
        nSelEnd=-1;
      }
    }
    else if (nDirection & DN_UP)
    {
      if (nButton == BT_FINDNEXT)
      {
        nSelStart=0;
        nSelEnd=nInitialSelStart;
      }
      else
      {
        nSelStart=0;
        nSelEnd=nInitialSelEnd;
      }
    }
    else if (nDirection & DN_BEGINNING)
    {
      nSelStart=0;
      nSelEnd=-1;
    }
    else if (nDirection & DN_SELECTION)
    {
      nSelStart=nInitialSelStart;
      nSelEnd=nInitialSelEnd;
    }
    else if (nDirection & DN_ALLFILES)
    {
      nSelStart=0;
      nSelEnd=-1;
    }
    SetRedraw(hWndCurrentEdit, false);

    try
    {
      AkelPad.SetSel(nSelStart, nSelEnd);
      nSelStart=AkelPad.GetSelStart();
      nSelEnd=AkelPad.GetSelEnd();
      pSelText=AkelPad.GetSelText();

      if (nButton == BT_FINDNEXT)
      {
        if (pArray=pSelText.match(oPattern))
        {
          if (nDirection & DN_UP)
          {
            for (i=0; pArray[i]; ++i);
            AkelPad.SetSel(nSelStart + (pArray.lastIndex - pArray[i - 1].length), nSelStart + pArray.lastIndex);
          }
          else
          {
            AkelPad.SetSel(nSelStart + pArray.index, nSelStart + pArray.index + pArray[0].length);
          }
          SetRedraw(hWndCurrentEdit, true);
          nResult=AkelPad.GetSelStart();
        }
        else
        {
          AkelPad.SetSel(nInitialSelStart, nInitialSelEnd);
          SetRedraw(hWndCurrentEdit, true);

          if (nDirection & DN_ALLFILES)
          {
            //Next MDI frame
            AkelPad.SendMessage(hMainWnd, 273 /*WM_COMMAND*/, 4404 /*IDM_NONMENU_MDINEXT*/, 0);
            hWndCurrentEdit=AkelPad.GetEditWnd();
            if (hWndCurrentEdit != hWndInitialEdit)
            {
              AkelPad.SetSel(0, 0);
              continue;
            }
          }
          AkelPad.MessageBox(hWndDialog, GetLangString(18), pScriptName, 64 /*MB_ICONINFORMATION*/);
        }
      }
      else if (nButton == BT_REPLACEALL)
      {
        pResult=pSelText.replace(oPattern, pReplaceWithEsc);
        AkelPad.ReplaceSel(pResult);

        if (nDirection & DN_SELECTION)
          AkelPad.SetSel(nSelStart, nSelStart + pResult.length);
        else
          AkelPad.SetSel(nInitialSelStart, nInitialSelEnd);
        SetRedraw(hWndCurrentEdit, true);

        if (nDirection & DN_ALLFILES)
        {
          //Next MDI frame
          AkelPad.SendMessage(hMainWnd, 273 /*WM_COMMAND*/, 4404 /*IDM_NONMENU_MDINEXT*/, 0);
          hWndCurrentEdit=AkelPad.GetEditWnd();
          if (hWndCurrentEdit != hWndInitialEdit)
          {
            AkelPad.SetSel(0, 0);
            continue;
          }
        }
      }
    }
    catch (nError)
    {
      SetRedraw(hWndCurrentEdit, true);
      AkelPad.MessageBox(hWndDialog, nError.description, pScriptName, 16 /*MB_ICONERROR*/);
    }
    break;
  }
  return nResult;
}


//Functions
function SetWindowFontAndTextA(hWnd, hFont, pText)
{
  var lpWindowText;

  AkelPad.SendMessage(hWnd, 48 /*WM_SETFONT*/, hFont, true);

  if (lpWindowText=AkelPad.MemAlloc(256))
  {
    AkelPad.MemCopy(lpWindowText, pText.substr(0, 255), DT_ANSI);
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(lpWindowText);
    oFunction.Call("user32::SetWindowTextA");

    AkelPad.MemFree(lpWindowText);
  }
}

function SetRedraw(hWnd, bRedraw)
{
  if (bRedraw == false)
  {
    AkelPad.SendMessage(hWnd, 11 /*WM_SETREDRAW*/, false, 0);
  }
  else if (bRedraw == true)
  {
    AkelPad.SendMessage(hWnd, 11 /*WM_SETREDRAW*/, true, 0);

    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(0);
    oFunction.AddParameter(true);
    oFunction.Call("user32::InvalidateRect");
  }
}

function EnableWindow(hWnd, bEnable)
{
  oFunction.AddParameter(hWnd);
  oFunction.AddParameter(bEnable);
  oFunction.Call("user32::EnableWindow");
}

function CenterWindow(hWndParent, hWnd)
{
  var DT_ANSI    =0
  var DT_UNICODE =1
  var DT_WORD    =2
  var DT_DWORD   =3

  var lpRect;
  var nLeftParent;
  var nTopParent;
  var nRightParent;
  var nBottomParent;
  var nLeft;
  var nTop;
  var nRight;
  var nBottom;
  var X;
  var Y;

  if (lpRect=AkelPad.MemAlloc(16))  //sizeof(RECT)
  {
    if (!hWndParent)
      hWndParent=oFunction.Call("user32::GetDesktopWindow");

    //Get rect
    oFunction.AddParameter(hWndParent);
    oFunction.AddParameter(lpRect);
    oFunction.Call("user32::GetWindowRect");

    nLeftParent=AkelPad.MemRead(lpRect, DT_DWORD);
    nTopParent=AkelPad.MemRead(lpRect + 4, DT_DWORD);
    nRightParent=AkelPad.MemRead(lpRect + 8, DT_DWORD);
    nBottomParent=AkelPad.MemRead(lpRect + 12, DT_DWORD);

    //Get rect
    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(lpRect);
    oFunction.Call("user32::GetWindowRect");

    nLeft=AkelPad.MemRead(lpRect, DT_DWORD);
    nTop=AkelPad.MemRead(lpRect + 4, DT_DWORD);
    nRight=AkelPad.MemRead(lpRect + 8, DT_DWORD);
    nBottom=AkelPad.MemRead(lpRect + 12, DT_DWORD);

    //Center window
    X=nLeftParent + ((nRightParent - nLeftParent) / 2 - (nRight - nLeft) / 2);
    Y=nTopParent + ((nBottomParent - nTopParent) / 2 - (nBottom - nTop) / 2);

    oFunction.AddParameter(hWnd);
    oFunction.AddParameter(0);
    oFunction.AddParameter(X);
    oFunction.AddParameter(Y);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0);
    oFunction.AddParameter(0x15);  //SWP_NOZORDER|SWP_NOACTIVATE|SWP_NOSIZE
    oFunction.Call("user32::SetWindowPos");

    AkelPad.MemFree(lpRect);
  }
}

function GetParent(pFile)
{
  var i;

  for (i=pFile.length - 1; i >= 0; --i)
  {
    if (pFile.charAt(i) == '\\')
      return pFile.substr(0, i);
  }
  return "";
}

function GetLangString(nStringID)
{
  var nLangID;

  nLangID=oFunction.Call("kernel32::GetUserDefaultLangID");
  nLangID=nLangID & 0x3ff; //PRIMARYLANGID

  if (nLangID == 0x19) //LANG_RUSSIAN
  {
    if (nStringID == 0)
      return "Версия JScript ниже, чем 5.5.";
    if (nStringID == 1)
      return "Отмена"
    if (nStringID == 2)
      return "Что:";
    if (nStringID == 3)
      return "Чем:";
    if (nStringID == 4)
      return "Учитывать регистр";
    if (nStringID == 5)
      return "Глобально";
    if (nStringID == 6)
      return "Многострочно";
    if (nStringID == 7)
      return "Esc-последовательности";
    if (nStringID == 8)
      return "Направление";
    if (nStringID == 9)
      return "Вниз";
    if (nStringID == 10)
      return "Вверх";
    if (nStringID == 11)
      return "С начала";
    if (nStringID == 12)
      return "В выделении";
    if (nStringID == 13)
      return "Все файлы";
    if (nStringID == 14)
      return "Найти далее";
    if (nStringID == 15)
      return "Заменить";
    if (nStringID == 16)
      return "Заменить всё";
    if (nStringID == 17)
      return "Синтаксическая ошибка:\n \\\\ - обратный слэш\n \\r - конец строки\n \\t - знак табуляции";
    if (nStringID == 18)
      return "Поиск завершен.";
  }
  else
  {
    if (nStringID == 0)
      return "JScript version in less than 5.5.";
    if (nStringID == 1)
      return "Cancel"
    if (nStringID == 2)
      return "What:"
    if (nStringID == 3)
      return "With:"
    if (nStringID == 4)
      return "Case sensitive";
    if (nStringID == 5)
      return "Global";
    if (nStringID == 6)
      return "Multiline";
    if (nStringID == 7)
      return "Esc-sequences";
    if (nStringID == 8)
      return "Direction";
    if (nStringID == 9)
      return "Down";
    if (nStringID == 10)
      return "Up";
    if (nStringID == 11)
      return "Beginning";
    if (nStringID == 12)
      return "In selection";
    if (nStringID == 13)
      return "All files";
    if (nStringID == 14)
      return "Find next";
    if (nStringID == 15)
      return "Replace";
    if (nStringID == 16)
      return "Replace all";
    if (nStringID == 17)
      return "Syntax error:\n \\\\ - backslash\n \\r - line feed\n \\t - tabulation";
    if (nStringID == 18)
      return "Search finished.";
  }
  return "";
}
