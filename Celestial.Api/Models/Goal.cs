using System.ComponentModel.DataAnnotations;

namespace Celestial.Api.Models
{
    public class Goal
    {
        public int Id { get; set; }
        
        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;
        
        public string Description { get; set; } = string.Empty;
        
        public DateTime TargetDate { get; set; }
        
        public bool IsAchieved { get; set; }
        
        [Required]
        public int UserId { get; set; }
        public User? User { get; set; }
        
        public List<CelestialTask> Tasks { get; set; } = new();
    }
}
