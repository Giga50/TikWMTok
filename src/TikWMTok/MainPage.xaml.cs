
using System;
using Windows.UI.Xaml;
using Windows.UI.Xaml.Controls;
using Windows.Web.Http;
using Windows.Data.Json;

namespace TikWMTok
{
    public sealed partial class MainPage : Page
    {
        private const string ApiUrl =
            "https://tikwmtok-api-fdat.onrender.com/api/feed";

        public MainPage()
        {
            this.InitializeComponent();
            LoadFeed();
        }

        private async void LoadFeed()
        {
            try
            {
                using (HttpClient client = new HttpClient())
                {
                    string response = await client.GetStringAsync(
                        new Uri(ApiUrl));

                    JsonObject data = JsonObject.Parse(response);
                    JsonArray videos = data.GetNamedArray("videos");

                    StatusText.Text = videos.Count == 0
                        ? "Пока нет видео"
                        : "Видео загружены: " + videos.Count;
                }
            }
            catch (Exception)
            {
                StatusText.Text = "Не удалось подключиться к серверу";
            }
        }
    }
}
