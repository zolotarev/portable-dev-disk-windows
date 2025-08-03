/// Select complite lines 

var AkelPad=new ActiveXObject("AkelPad.document"); 

var hEditWnd=AkelPad.GetEditWnd(); 
var nSelStart=AkelPad.GetSelStart(); 
var nSelEnd=AkelPad.GetSelEnd(); 

SelCompliteLine(hEditWnd, nSelStart, nSelEnd); 


//Functions 
function SelCompliteLine(hWnd, nMinSel, nMaxSel) 
{ 
  var nMinLine; 
  var nMaxLine; 
  var nMinLineIndex = 0; 
  var nMaxLineIndex; 
  var nMaxLineLength; 

 if (nMinSel <= nMaxSel) 
{ 
    nMinLine=AkelPad.SendMessage(hWnd, 1078 /*EM_EXLINEFROMCHAR*/, 0, nMinSel); 
    nMaxLine=AkelPad.SendMessage(hWnd, 1078 /*EM_EXLINEFROMCHAR*/, 0, nMaxSel); 
    nMinLineIndex=AkelPad.SendMessage(hWnd, 187 /*EM_LINEINDEX*/, nMinLine, 0); 
    nMaxLineIndex=AkelPad.SendMessage(hWnd, 187 /*EM_LINEINDEX*/, nMaxLine, 0); 
    nMaxLineLength=AkelPad.SendMessage(hWnd, 193 /*EM_LINELENGTH*/, nMaxSel, 0); 

    if (nMaxLineIndex == nMaxSel) --nMaxLine; 
    else if (nMaxLineLength) nMaxSel=nMaxLineIndex + nMaxLineLength + 1; 
    nMinSel=nMinLineIndex; 

    AkelPad.SetSel(nMinSel, nMaxSel); 
    return nMaxLine - nMinLine + 1; 
  } 
  return 0; 
}