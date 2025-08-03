///Создание нового файла на основе содержимого выделенного файла в списке свежих 

var AkelPad = new ActiveXObject("AkelPad.document"); 

var fileName = WScript.Arguments(0); 

if (fileName != '') 
{ 
   //Проверка существования файла 
   var fso = new ActiveXObject("Scripting.FileSystemObject"); 
   if (fso.FileExists(fileName)) 
   { 
      //Считывание содержимого файла 
      //var Content = AkelPad.ReadFile(fileName, 0x1|0x2, 0, 0);      //2-й параметр: OD_ADT_BINARY_ERROR|OD_ADT_REG_CODEPAGE 
      var Content=AkelPad.GetSelText();
      if (Content == "") var Content = AkelPad.ReadFile(fileName, 0x1|0x2, 0, 0);

      //Создание (закладки) нового файла 
      AkelPad.SendMessage(AkelPad.GetMainWnd(), 273, 4101, 0); 

      //Запись содержимого в окно редактирования Akel'а 
      AkelPad.ReplaceSel(Content); 
      
      //Установка курсора в начало файла 
      AkelPad.SetSel(0, 0); 
   } 
}