using System.ComponentModel.DataAnnotations;

namespace Celestial.Api.Models
{
    public class CelestialTask
    {
        public int Id { get; set; }
        
        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;
        
        public string Description { get; set; } = string.Empty;
        
        public bool IsCompleted { get; set; }
        
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        public DateTime? DueDate { get; set; }
        
        public string Priority { get; set; } = "Medium"; // Low, Medium, High
        
        public int? GoalId { get; set; }
        public Goal? Goal { get; set; }
        
        [Required]
        public int UserId { get; set; }
        public User? User { get; set; }
    }
}
