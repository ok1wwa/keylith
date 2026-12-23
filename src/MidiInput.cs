using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Windows.Forms;

internal sealed partial class Studio
{
    // CALLBACK_WINDOW keeps MIDI messages on the UI thread.
    [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
    private struct MidiCaps
    {
        public ushort Manufacturer, Product;
        public uint Version;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst=32)] public string Name;
        public uint Support;
    }

    [DllImport("winmm.dll")] private static extern uint midiInGetNumDevs();
    [DllImport("winmm.dll", CharSet=CharSet.Unicode, ExactSpelling=true)]
    private static extern uint midiInGetDevCapsW(UIntPtr id, out MidiCaps caps, uint size);
    [DllImport("winmm.dll")] private static extern uint midiInOpen(out IntPtr handle, uint id, IntPtr window, UIntPtr instance, uint flags);
    [DllImport("winmm.dll")] private static extern uint midiInStart(IntPtr handle);
    [DllImport("winmm.dll")] private static extern uint midiInStop(IntPtr handle);
    [DllImport("winmm.dll")] private static extern uint midiInClose(IntPtr handle);
    private IntPtr input;
    private readonly List<uint> ports = new List<uint>();

    private void ListInputs()
    {
        ports.Clear();
        var names=new List<string>();
        uint count=midiInGetNumDevs();
        for(uint i=0;i<count;i++)
        {
            if(midiInGetDevCapsW((UIntPtr)i,out var caps,(uint)Marshal.SizeOf(typeof(MidiCaps)))!=0) continue;
            ports.Add(i);
            names.Add(caps.Name);
        }
        view.CoreWebView2.PostWebMessageAsJson(new System.Web.Script.Serialization.JavaScriptSerializer().Serialize(new { midiPorts=names }));
    }

    private void Disconnect()
    {
        if(input==IntPtr.Zero) return;
        midiInStop(input);
        midiInClose(input);
        input=IntPtr.Zero;
    }

    private void OpenInput(int index)
    {
        Disconnect();
        if(smoke || index<0 || index>=ports.Count) return;
        if(midiInOpen(out var handle,ports[index],Handle,UIntPtr.Zero,0x10000)==0)
        {
            input=handle;
            if(midiInStart(input)==0) return;
            Disconnect();
        }
        view.CoreWebView2.PostWebMessageAsString("midi-error");
    }

    protected override void WndProc(ref Message m)
    {
        if(m.Msg==0x3C3 && input!=IntPtr.Zero && m.WParam==input)
        {
            int data=(int)(m.LParam.ToInt64()&0xffffff);
            int kind=(data>>4)&15;
            if(kind==8 || kind==9)
                view.CoreWebView2.PostWebMessageAsJson("{\"midi\":"+data+"}");
        }
        base.WndProc(ref m);
    }

    protected override void OnFormClosed(FormClosedEventArgs e)
    {
        Disconnect();
        base.OnFormClosed(e);
    }
}

