namespace CashierPlatform.Core.Options;

public class PlatformOptions
{
    public const string SectionName = "Platform";

    public string Name { get; set; } = "cashier";

    public string RunMode { get; set; } = Constants.RunModes.Cloud;

    public string DatabaseProvider { get; set; } = "Sqlite";
}

public class JwtOptions
{
    public const string SectionName = "Jwt";

    public string SecretKey { get; set; } = "CashierPlatformDefaultDevSecretKeyChangeInProduction2027!";

    public string Issuer { get; set; } = "CashierPlatform.Api";

    public string Audience { get; set; } = "CashierPlatform.Client";

    public int ExpiryHours { get; set; } = 12;
}
