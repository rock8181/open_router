using System;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Windows.Forms;

class KeepAwakeForm : Form
{
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern uint SetThreadExecutionState(uint esFlags);

    const uint ES_CONTINUOUS = 0x80000000;
    const uint ES_SYSTEM_REQUIRED = 0x00000001;
    const uint ES_DISPLAY_REQUIRED = 0x00000002;

    readonly NumericUpDown hoursInput = new NumericUpDown();
    readonly NumericUpDown minutesInput = new NumericUpDown();
    readonly CheckBox keepDisplayCheck = new CheckBox();
    readonly Button startButton = new Button();
    readonly Button stopButton = new Button();
    readonly Label statusLabel = new Label();
    readonly Timer tickTimer = new Timer();
    readonly Timer refreshTimer = new Timer();

    DateTime endsAt;
    bool active;

    public KeepAwakeForm()
    {
        Text = "S3 절전 방지 타이머";
        Font = new Font("Malgun Gothic", 9f);
        FormBorderStyle = FormBorderStyle.FixedSingle;
        MaximizeBox = false;
        StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(400, 230);

        Label title = new Label();
        title.Text = "설정한 시간 동안 S3 절전 진입을 막습니다";
        title.Location = new Point(20, 16);
        title.AutoSize = true;
        Controls.Add(title);

        hoursInput.Location = new Point(20, 48);
        hoursInput.Width = 60;
        hoursInput.Minimum = 0;
        hoursInput.Maximum = 24;
        Controls.Add(hoursInput);

        Label hoursLabel = new Label();
        hoursLabel.Text = "시간";
        hoursLabel.Location = new Point(84, 52);
        hoursLabel.AutoSize = true;
        Controls.Add(hoursLabel);

        minutesInput.Location = new Point(120, 48);
        minutesInput.Width = 60;
        minutesInput.Minimum = 0;
        minutesInput.Maximum = 59;
        minutesInput.Value = 30;
        Controls.Add(minutesInput);

        Label minutesLabel = new Label();
        minutesLabel.Text = "분";
        minutesLabel.Location = new Point(184, 52);
        minutesLabel.AutoSize = true;
        Controls.Add(minutesLabel);

        keepDisplayCheck.Text = "화면도 켜 두기";
        keepDisplayCheck.Location = new Point(20, 82);
        keepDisplayCheck.AutoSize = true;
        Controls.Add(keepDisplayCheck);

        startButton.Text = "시작";
        startButton.Location = new Point(20, 112);
        startButton.Size = new Size(120, 34);
        startButton.Click += StartClicked;
        Controls.Add(startButton);

        stopButton.Text = "중지";
        stopButton.Location = new Point(150, 112);
        stopButton.Size = new Size(120, 34);
        stopButton.Enabled = false;
        stopButton.Click += StopClicked;
        Controls.Add(stopButton);

        statusLabel.Text = "대기 중";
        statusLabel.Location = new Point(20, 162);
        statusLabel.AutoSize = true;
        statusLabel.Font = new Font("Consolas", 14f, FontStyle.Bold);
        Controls.Add(statusLabel);

        tickTimer.Interval = 1000;
        tickTimer.Tick += TickElapsed;
        refreshTimer.Interval = 30000;
        refreshTimer.Tick += delegate { if (active) ApplyRequest(); };

        FormClosing += delegate { ReleaseRequest(); };
    }

    void StartClicked(object sender, EventArgs e)
    {
        int totalSeconds = (int)(hoursInput.Value * 3600 + minutesInput.Value * 60);
        if (totalSeconds <= 0)
        {
            MessageBox.Show("시간을 1분 이상 설정하세요.", Text, MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return;
        }
        endsAt = DateTime.Now.AddSeconds(totalSeconds);
        active = true;
        ApplyRequest();
        tickTimer.Start();
        refreshTimer.Start();
        hoursInput.Enabled = false;
        minutesInput.Enabled = false;
        startButton.Enabled = false;
        stopButton.Enabled = true;
        UpdateStatus();
    }

    void StopClicked(object sender, EventArgs e)
    {
        Finish("중지됨 - 절전 방지 해제");
    }

    void TickElapsed(object sender, EventArgs e)
    {
        if (!active) return;
        if (DateTime.Now >= endsAt)
        {
            Finish("완료 - 절전 방지 해제");
            System.Media.SystemSounds.Asterisk.Play();
            return;
        }
        UpdateStatus();
    }

    void UpdateStatus()
    {
        TimeSpan remaining = endsAt - DateTime.Now;
        if (remaining < TimeSpan.Zero) remaining = TimeSpan.Zero;
        statusLabel.Text = string.Format("남은 시간 {0:00}:{1:00}:{2:00}", (int)remaining.TotalHours, remaining.Minutes, remaining.Seconds);
    }

    void Finish(string message)
    {
        active = false;
        tickTimer.Stop();
        refreshTimer.Stop();
        ReleaseRequest();
        hoursInput.Enabled = true;
        minutesInput.Enabled = true;
        startButton.Enabled = true;
        stopButton.Enabled = false;
        statusLabel.Text = message;
    }

    void ApplyRequest()
    {
        uint flags = ES_CONTINUOUS | ES_SYSTEM_REQUIRED;
        if (keepDisplayCheck.Checked) flags |= ES_DISPLAY_REQUIRED;
        SetThreadExecutionState(flags);
    }

    void ReleaseRequest()
    {
        SetThreadExecutionState(ES_CONTINUOUS);
    }
}

static class Program
{
    [STAThread]
    static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new KeepAwakeForm());
    }
}
