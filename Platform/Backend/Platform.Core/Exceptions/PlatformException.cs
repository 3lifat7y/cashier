using System.Net;

namespace CashierPlatform.Core.Exceptions;

public class PlatformException : Exception
{
    public HttpStatusCode StatusCode { get; }

    public string ErrorCode { get; }

    public PlatformException(string message, HttpStatusCode statusCode = HttpStatusCode.BadRequest, string errorCode = "platform_error")
        : base(message)
    {
        StatusCode = statusCode;
        ErrorCode = errorCode;
    }
}
