<?xml version='1.0'?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="xml" encoding="utf-8" />

  <xsl:template match="/">
    <jobs>
      <xsl:for-each select='//f[@c = "C_CSlnDoAssocSyW"]'>
        <job>
          <name>
            <xsl:value-of select='@m_sGivenName'/>
          </name>
          <xsl:for-each select='.//f[@k="m_TreeStorePathv"]'>
            <pth>
              <xsl:for-each select='.//f[@c="C_CDriveLetterLE"]'>
                <xsl:value-of select='.'/>
                <xsl:text>:\</xsl:text>
              </xsl:for-each>
              <xsl:for-each select='.//f[@c="C_CServerNameLed"]'>
                <xsl:text>\\</xsl:text>
                <xsl:value-of select='.'/>
                <xsl:text>\</xsl:text>
              </xsl:for-each>
              <xsl:for-each select='.//f[@c="C_CSharepointLed"]'>
                <xsl:value-of select='.'/>
                <xsl:text>\</xsl:text>                
              </xsl:for-each>
              <xsl:for-each select='following-sibling::f[@k="m_PathFromTreeSv"]//f[@c="C_CDaString"]'>
                <xsl:value-of select='.'/>
                <xsl:text>\</xsl:text>
              </xsl:for-each>
            </pth>
          </xsl:for-each>
          <xsl:for-each select='.//f[@m_sName="Schedule"]'>
            <xsl:for-each select='.//f[@m_sName="drive_connected_scheduler"]'>
              <drive_connected_scheduler>
                <xsl:value-of select='@m_Value'/>
              </drive_connected_scheduler>
            </xsl:for-each>
            <xsl:for-each select='.//f[@m_sName="every_time_period_scheduler"]'>
              <every_time_period_scheduler>
                <xsl:value-of select='@m_Value'/>
              </every_time_period_scheduler>
            </xsl:for-each>
            <xsl:for-each select='.//f[@m_sName="every_time_period_scheduler_list"]'>
              <every_time_period_scheduler_list>
                <xsl:value-of select='@m_Value'/>
              </every_time_period_scheduler_list>
            </xsl:for-each>
            <xsl:for-each select='.//f[@m_sName="when_file_changed_scheduler"]'>
              <when_file_changed_scheduler>
                <xsl:value-of select='@m_Value'/>
              </when_file_changed_scheduler>
            </xsl:for-each>
            <xsl:for-each select='.//f[@m_sName="after_log_on_scheduler"]'>
              <after_log_on_scheduler>
                <xsl:value-of select='@m_Value'/>
              </after_log_on_scheduler>
            </xsl:for-each>
            <xsl:for-each select='.//f[@m_sName="before_log_out_scheduler"]'>
              <before_log_out_scheduler>
                <xsl:value-of select='@m_Value'/>
              </before_log_out_scheduler>
            </xsl:for-each>
            <xsl:for-each select='.//f[@m_sName="using_WTS_scheduler"]'>
              <using_WTS_scheduler>
                <xsl:value-of select='@m_Value'/>
              </using_WTS_scheduler>
            </xsl:for-each>
          </xsl:for-each>
          <xsl:for-each select='.//f[@m_sName="PermitionFilter"]'>
            <xsl:for-each select='.//f[@c="C_CFilterOptionJ"]'>
              <include>
                <xsl:value-of select='@m_Value'/>
              </include>
              <xsl:for-each select='.//f[@m_sName="MT_after" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="MT_before" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="FS_at_least" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="FS_not_more" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Read_Only" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Archive" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Hidden" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="System" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Compressed" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Encrypted" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Status_new" and @m_Value!="1"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Status_changed" and @m_Value!="1"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Status_deleted" and @m_Value!="1"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Apply_to" and @m_Value!="1"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
            </xsl:for-each>
          </xsl:for-each>
          <xsl:for-each select='.//f[@m_sName="ExclusionFilter"]'>
            <xsl:for-each select='.//f[@c="C_CFilterOptionJ"]'>
              <exclude>
                <xsl:value-of select='@m_Value'/>
              </exclude>
              <xsl:for-each select='.//f[@m_sName="MT_after" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="MT_before" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="FS_at_least" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="FS_not_more" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Read_Only" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Archive" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Hidden" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="System" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Compressed" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Encrypted" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Status_new" and @m_Value!="1"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Status_changed" and @m_Value!="1"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Status_deleted" and @m_Value!="1"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
              <xsl:for-each select='.//f[@m_sName="Apply_to" and @m_Value!="0"]'>
                <truncated>
                  <xsl:value-of select='@m_sName'/>
                </truncated>
              </xsl:for-each>
            </xsl:for-each>
          </xsl:for-each>
        </job>
      </xsl:for-each>
    </jobs>
  </xsl:template>

</xsl:stylesheet>
