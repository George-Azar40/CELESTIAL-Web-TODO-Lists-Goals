using System.Text;
using Celestial.Api.Data;
using Celestial.Api.Models;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddDbContext<CelestialDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("CelestialConnection")));

// JWT Authentication
var jwtSettings = builder.Configuration.GetSection("Jwt");
var key = Encoding.ASCII.GetBytes(jwtSettings["Key"]!);

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(key)
    };
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll",
        policy =>
        {
            policy.AllowAnyOrigin()
                   .AllowAnyMethod()
                   .AllowAnyHeader();
        });
});

builder.Services.AddControllers().AddJsonOptions(options =>
{
    options.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
});
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

var app = builder.Build();

// Seed database
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    var context = services.GetRequiredService<CelestialDbContext>();
    
    if (!context.Users.Any())
    {
        var commander = new User
        {
            Username = "commander",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("cosmos123"),
            FullName = "Commander George"
        };
        context.Users.Add(commander);
        context.SaveChanges();

        var goal = new Goal
        {
            Title = "Master the Cosmos",
            Description = "A journey to understand the fabric of the universe.",
            TargetDate = DateTime.UtcNow.AddMonths(6),
            IsAchieved = false,
            UserId = commander.Id
        };
        context.Goals.Add(goal);
        context.SaveChanges();

        context.Tasks.AddRange(
            new CelestialTask { Title = "Study String Theory", Description = "Dive deep into multidimensional physics.", Priority = "High", GoalId = goal.Id, UserId = commander.Id },
            new CelestialTask { Title = "Observe the Andromeda Galaxy", Description = "Capture high-resolution images of our neighbor.", Priority = "Medium", GoalId = goal.Id, UserId = commander.Id },
            new CelestialTask { Title = "Synthesize Stardust", Description = "Recreate the conditions of a supernova in a lab.", Priority = "High", GoalId = goal.Id, UserId = commander.Id }
        );
        context.SaveChanges();
    }
}

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("AllowAll");

app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
