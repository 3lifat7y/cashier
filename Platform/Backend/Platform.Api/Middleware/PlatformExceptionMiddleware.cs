using System.Net;
using System.Text.Json;
using CashierPlatform.Core.Exceptions;
using Microsoft.AspNetCore.Mvc;

namespace CashierPlatform.Api.Middleware;

public class PlatformExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<PlatformExceptionMiddleware> _logger;

    public PlatformExceptionMiddleware(RequestDelegate next, ILogger<PlatformExceptionMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (PlatformException ex)
        {
            await WriteProblemAsync(context, (int)ex.StatusCode, ex.ErrorCode, ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception on {Method} {Path}", context.Request.Method, context.Request.Path);
            await WriteProblemAsync(
                context,
                (int)HttpStatusCode.InternalServerError,
                "internal_error",
                "حدث خطأ غير متوقع في الخادم.");
        }
    }

    private static async Task WriteProblemAsync(HttpContext context, int statusCode, string code, string detail)
    {
        if (context.Response.HasStarted)
        {
            return;
        }

        context.Response.StatusCode = statusCode;
        context.Response.ContentType = "application/problem+json";

        var problem = new ProblemDetails
        {
            Status = statusCode,
            Title = code,
            Detail = detail,
            Instance = context.Request.Path
        };
        problem.Extensions["code"] = code;

        await context.Response.WriteAsync(JsonSerializer.Serialize(problem));
    }
}
