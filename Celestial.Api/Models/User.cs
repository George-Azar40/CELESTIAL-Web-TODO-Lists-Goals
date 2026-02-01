using System.ComponentModel.DataAnnotations;

namespace Celestial.Api.Models
{
    public class User
    {
        public int Id { get; set; }
        
        [Required]
        [MaxLength(100)]
        public string Username { get; set; } = string.Empty;
        
        [Required]
        public string PasswordHash { get; set; } = string.Empty;
        
        public string FullName { get; set; } = string.Empty;
        
        public List<Goal> Goals { get; set; } = new();
        public List<CelestialTask> Tasks { get; set; } = new();
    }
}
