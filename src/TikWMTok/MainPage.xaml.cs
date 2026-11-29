
using System;
using System.Collections.Generic;
using System.Net.Http;
using System.Threading.Tasks;
using Windows.Data.Json;
using Windows.UI.Xaml;
using Windows.UI.Xaml.Controls;

namespace TikWMTok
{
    public sealed partial class MainPage : Page
    {
        private const string ApiUrl =
            "https://tikwmtok-api-fdat.onrender.com/api/feed";

        private static readonly HttpClient Client = new HttpClient
        {
            Timeout = TimeSpan.FromSeconds(90)
        };

        private readonly List<FeedVideo> _videos =
            new List<FeedVideo>();

        private double _pageHeight = 640;
        private int _currentIndex = -1;
        private bool _isLoading;

        public MainPage()
        {
            InitializeComponent();
            Loaded += MainPage_Loaded;
            SizeChanged += MainPage_SizeChanged;
        }

        private async void MainPage_Loaded(
            object sender, RoutedEventArgs e)
        {
            await LoadFeed();
        }

        private async Task<string> DownloadFeed()
        {
            Exception lastError = null;

            for (int attempt = 1; attempt <= 2; attempt++)
            {
                StatusText.Text = attempt == 1
                    ? "Подключаемся к серверу..."
                    : "Сервер просыпается, повторяем запрос...";

                try
                {
                    return await Client.GetStringAsync(
                        new Uri(ApiUrl));
                }
                catch (Exception ex)
                {
                    lastError = ex;

                    if (attempt < 2)
                        await Task.Delay(4000);
                }
            }

            throw new Exception(
                "Сервер не ответил после двух попыток.",
                lastError);
        }

        private async Task LoadFeed()
        {
            if (_isLoading)
                return;

            _isLoading = true;
            StatusText.Text = "Подключаемся...";

            try
            {
                string response = await DownloadFeed();

                JsonObject data = JsonObject.Parse(response);
                IJsonValue videosValue;

                if (!data.TryGetValue("videos", out videosValue) ||
                    videosValue.ValueType != JsonValueType.Array)
                {
                    StatusText.Text = "Ошибка формата ленты";
                    return;
                }

                JsonArray array = videosValue.GetArray();
                _videos.Clear();

                foreach (IJsonValue value in array)
                {
                    if (value.ValueType != JsonValueType.Object)
                        continue;

                    JsonObject item = value.GetObject();

                    string videoUrl =
                        ReadString(item, "videoUrl");

                    if (String.IsNullOrWhiteSpace(videoUrl))
                        continue;

                    Uri parsedUri;

                    if (!Uri.TryCreate(
                        videoUrl,
                        UriKind.Absolute,
                        out parsedUri))
                        continue;

                    if (parsedUri.Scheme != "https" &&
                        parsedUri.Scheme != "http")
                        continue;

                    _videos.Add(new FeedVideo
                    {
                        VideoUrl = videoUrl,
                        Author = ReadString(item, "author"),
                        Username = ReadString(item, "username"),
                        Description = ReadString(item, "description"),
                        Views = ReadString(item, "views"),
                        Likes = ReadString(item, "likes"),
                        Comments = ReadString(item, "comments")
                    });
                }

                VideoPlayer.Stop();
                VideoPlayer.Source = null;
                FeedPages.Children.Clear();

                _pageHeight = FeedScroller.ActualHeight;

                if (_pageHeight < 100)
                    _pageHeight = 640;

                foreach (FeedVideo video in _videos)
                {
                    Grid page = new Grid();
                    page.Height = _pageHeight;
                    FeedPages.Children.Add(page);
                }

                _currentIndex = -1;

                if (_videos.Count == 0)
                {
                    StatusText.Text = "Видео не найдены";
                    AuthorText.Text = "";
                    DescriptionText.Text = "Попробуй обновить ленту";
                    StatsText.Text = "";
                    return;
                }

                StatusText.Text = _videos.Count + " видео";
                FeedScroller.ChangeView(0, 0, null, true);
                ShowVideo(0);
            }
            catch (Exception ex)
            {
                StatusText.Text = "Не удалось загрузить ленту";
                DescriptionText.Text =
                    "Проверь интернет и попробуй обновить. " +
                    ex.Message;
            }
            finally
            {
                _isLoading = false;
            }
        }

        private static string ReadString(
            JsonObject obj, string key)
        {
            IJsonValue value;

            if (!obj.TryGetValue(key, out value))
                return "";

            if (value.ValueType == JsonValueType.String)
                return value.GetString();

            if (value.ValueType == JsonValueType.Number)
                return value.GetNumber().ToString("0");

            return "";
        }

        private void ShowVideo(int index)
        {
            if (index < 0 ||
                index >= _videos.Count ||
                index == _currentIndex)
                return;

            _currentIndex = index;
            FeedVideo video = _videos[index];

            try
            {
                VideoPlayer.Stop();
                VideoPlayer.Source = new Uri(video.VideoUrl);
                VideoPlayer.Play();
            }
            catch
            {
                StatusText.Text = "Не удалось открыть видео";
            }

            AuthorText.Text =
                String.IsNullOrWhiteSpace(video.Username)
                ? video.Author
                : video.Author + "  @" + video.Username;

            DescriptionText.Text = video.Description;

            StatsText.Text =
                "Просмотры " + FormatCount(video.Views) +
                "   Лайки " + FormatCount(video.Likes) +
                "   Комментарии " + FormatCount(video.Comments);

            StatusText.Text =
                (index + 1) + " / " + _videos.Count;
        }

        private static string FormatCount(string value)
        {
            long number;

            if (Int64.TryParse(value, out number))
            {
                if (number >= 1000000)
                    return (number / 1000000.0).ToString("0.#") + "M";

                if (number >= 1000)
                    return (number / 1000.0).ToString("0.#") + "K";
            }

            return String.IsNullOrEmpty(value) ? "0" : value;
        }

        private void FeedScroller_ViewChanged(
            object sender, ScrollViewerViewChangedEventArgs e)
        {
            if (e.IsIntermediate ||
                _videos.Count == 0 ||
                _pageHeight <= 0)
                return;

            int index = (int)Math.Round(
                FeedScroller.VerticalOffset / _pageHeight);

            index = Math.Max(0,
                Math.Min(index, _videos.Count - 1));

            ShowVideo(index);
        }

        private void MainPage_SizeChanged(
            object sender, SizeChangedEventArgs e)
        {
            double newHeight = FeedScroller.ActualHeight;

            if (newHeight < 100)
                return;

            _pageHeight = newHeight;

            foreach (UIElement element in FeedPages.Children)
            {
                Grid page = element as Grid;

                if (page != null)
                    page.Height = _pageHeight;
            }

            if (_currentIndex >= 0)
            {
                FeedScroller.ChangeView(
                    null,
                    _currentIndex * _pageHeight,
                    null,
                    true);
            }
        }

        private async void RefreshButton_Click(
            object sender, RoutedEventArgs e)
        {
            VideoPlayer.Stop();
            await LoadFeed();
        }

        private void VideoPlayer_MediaFailed(
            object sender, ExceptionRoutedEventArgs e)
        {
            StatusText.Text =
                "Формат видео не поддерживается";
        }

        private sealed class FeedVideo
        {
            public string VideoUrl;
            public string Author;
            public string Username;
            public string Description;
            public string Views;
            public string Likes;
            public string Comments;
        }
    }
}
