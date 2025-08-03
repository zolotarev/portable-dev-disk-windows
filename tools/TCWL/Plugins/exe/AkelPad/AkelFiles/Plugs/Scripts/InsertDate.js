/// Insert time and date in specified format
//
// Time:
// h   Hours with no leading zero for single-digit hours; 12-hour clock.
// hh  Hours with leading zero for single-digit hours; 12-hour clock.
// H   Hours with no leading zero for single-digit hours; 24-hour clock.
// HH  Hours with leading zero for single-digit hours; 24-hour clock.
// m   Minutes with no leading zero for single-digit minutes.
// mm  Minutes with leading zero for single-digit minutes.
// s   Seconds with no leading zero for single-digit seconds.
// ss  Seconds with leading zero for single-digit seconds.
// t   One character time-marker string, such as A or P.
// tt  Multicharacter time-marker string, such as AM or PM.
//
// Date:
// d     Day of month as digits with no leading zero for single-digit days.
// dd    Day of month as digits with leading zero for single-digit days.
// ddd   Day of week as a three-letter abbreviation.
// dddd  Day of week as its full name.
// M     Month as digits with no leading zero for single-digit months.
// MM    Month as digits with leading zero for single-digit months.
// MMM   Month as a three-letter abbreviation.
// MMMM  Month as its full name.
// y     Year as last two digits, but with no leading zero for years less than 10.
// yy    Year as last two digits, but with leading zero for years less than 10.
// yyyy  Year represented by full four digits.
//
// Example:
// "H:mm:ss dd MMMM yyyy" -> "12:50:24 07 January 2008"

var AkelPad=new ActiveXObject("AkelPad.document");

//Options
var pFormat="H:mm dd.MM.yyyy";

var hMainWnd=AkelPad.GetMainWnd();
var oFunction=AkelPad.SystemFunction();
var pTime;

if (hMainWnd)
{
  pTime=TimeFormat(pFormat);
  AkelPad.ReplaceSel(pTime);
}


//Functions
function TimeFormat(pFormat)
{
  var DT_ANSI    =0
  var DT_UNICODE =1
  var DT_WORD    =2
  var DT_DWORD   =3

  var lpFormatBuffer;
  var lpTimeBuffer;
  var pTime="";

  if (lpFormatBuffer=AkelPad.MemAlloc(256))
  {
    AkelPad.MemCopy(lpFormatBuffer, pFormat.substr(0, 255), DT_ANSI);

    if (lpTimeBuffer=AkelPad.MemAlloc(256))
    {
      oFunction.AddParameter(1024);  //LOCALE_USER_DEFAULT
      oFunction.AddParameter(0);
      oFunction.AddParameter(0);
      oFunction.AddParameter(lpFormatBuffer);
      oFunction.AddParameter(lpTimeBuffer);
      oFunction.AddParameter(256);
      oFunction.Call("kernel32::GetTimeFormatA");

      oFunction.AddParameter(1024);  //LOCALE_USER_DEFAULT
      oFunction.AddParameter(0);
      oFunction.AddParameter(0);
      oFunction.AddParameter(lpTimeBuffer);
      oFunction.AddParameter(lpFormatBuffer);
      oFunction.AddParameter(256);
      oFunction.Call("kernel32::GetDateFormatA");

      pTime=AkelPad.MemRead(lpFormatBuffer, DT_ANSI);

      AkelPad.MemFree(lpTimeBuffer);
    }
    AkelPad.MemFree(lpFormatBuffer);
  }
  return pTime;
}
